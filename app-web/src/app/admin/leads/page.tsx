"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminDownload, adminFetch } from "@/lib/api/admin-client";
import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";
import {
  EMPTY_LEAD_FILTERS,
  LEAD_FILTER_DEBOUNCE_MS,
  type LeadFilters,
  areLeadFiltersEmpty,
  buildLeadsFilterParams,
  buildLeadsSearchParams,
  leadFiltersForQuery,
} from "@/lib/leads/lead-list-filters";
import { leadStatusBadgeClass, leadStatusLabel } from "@/lib/leads/lead-status";
import t from "@/components/admin/AdminTriumphPages.module.css";

type LeadsResponse = {
  items: Array<{
    id: string;
    submissionNumber: number;
    submittedAt: string;
    status: string;
    publicationVersion: number;
    isDemo?: boolean;
    preview: { firstName: string; lastName: string; email: string; phone: string };
  }>;
  total: number;
  page: number;
  pageSize: number;
};

type DealerOptionsResponse = {
  ok: boolean;
  fieldKey: string;
  options: Array<{ label: string; value: string }>;
};

const STATUS_OPTIONS = [
  { value: "", label: "Todos los estados" },
  { value: "RECEIVED", label: "Recibida" },
  { value: "PROCESSING", label: "En proceso" },
  { value: "CLOSED", label: "Cerrada" },
];

export default function AdminLeadsPage() {
  const [items, setItems] = useState<LeadsResponse["items"]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<LeadFilters>(EMPTY_LEAD_FILTERS);
  const [dealerOptions, setDealerOptions] = useState<DealerOptionsResponse["options"]>([]);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoExistingCount, setDemoExistingCount] = useState(0);
  const [demoBlockReason, setDemoBlockReason] = useState<"production" | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoMessage, setDemoMessage] = useState("");
  const [listGeneration, setListGeneration] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const listFetchSeqRef = useRef(0);

  const pageSize = 20;

  const debouncedEmail = useDebouncedValue(filters.email, LEAD_FILTER_DEBOUNCE_MS);
  const debouncedQ = useDebouncedValue(filters.q, LEAD_FILTER_DEBOUNCE_MS);

  const queryFilters = useMemo(
    () => leadFiltersForQuery(filters, { email: debouncedEmail, q: debouncedQ }),
    [filters.status, filters.dealerId, filters.from, filters.to, debouncedEmail, debouncedQ],
  );

  const statusCounts = useMemo(() => {
    const counts = { RECEIVED: 0, PROCESSING: 0, CLOSED: 0 };
    for (const item of items) {
      if (item.status in counts) {
        counts[item.status as keyof typeof counts] += 1;
      }
    }
    return counts;
  }, [items]);

  const loadDealers = useCallback(async () => {
    try {
      const data = await adminFetch<DealerOptionsResponse>("/api/admin/leads/filter-options/dealers");
      setDealerOptions(data.options);
    } catch {
      setDealerOptions([]);
    }
  }, []);

  const loadDemoStatus = useCallback(async () => {
    try {
      const data = await adminFetch<{
        ok: boolean;
        enabled: boolean;
        existingDemoCount: number;
        blockReason: "production" | null;
      }>("/api/admin/leads/demo/status");
      setDemoEnabled(data.enabled);
      setDemoExistingCount(data.existingDemoCount ?? 0);
      setDemoBlockReason(data.blockReason ?? null);
    } catch {
      setDemoEnabled(false);
      setDemoExistingCount(0);
      setDemoBlockReason(null);
    }
  }, []);

  useEffect(() => {
    void loadDealers();
    void loadDemoStatus();
  }, [loadDealers, loadDemoStatus]);

  useEffect(() => {
    const fetchSeq = ++listFetchSeqRef.current;
    const controller = new AbortController();
    const params = buildLeadsSearchParams(page, pageSize, queryFilters);
    setLoading(true);
    setError("");

    void adminFetch<LeadsResponse>(`/api/admin/leads?${params.toString()}`, { signal: controller.signal })
      .then((data) => {
        if (fetchSeq !== listFetchSeqRef.current) return;
        if (controller.signal.aborted) return;
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((err) => {
        if (fetchSeq !== listFetchSeqRef.current) return;
        if (controller.signal.aborted) return;
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Error");
      })
      .finally(() => {
        if (fetchSeq !== listFetchSeqRef.current) return;
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, queryFilters, listGeneration]);

  function updateFilter<K extends keyof LeadFilters>(key: K, value: LeadFilters[K]) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function clearFilters() {
    const queryEmpty = areLeadFiltersEmpty(queryFilters);
    const uiEmpty = areLeadFiltersEmpty(filters);
    if (queryEmpty && uiEmpty && page === 1) return;
    setFilters(EMPTY_LEAD_FILTERS);
    setPage(1);
  }

  const showClearFilters = !areLeadFiltersEmpty(filters) || !areLeadFiltersEmpty(queryFilters);

  async function runExport() {
    setExporting(true);
    setExportMessage("");
    try {
      const params = buildLeadsFilterParams(queryFilters);
      const blob = await adminDownload(`/api/admin/leads/export?${params.toString()}`);
      const stamp = new Date().toISOString().slice(0, 10);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `solicitudes-triumph-${stamp}.xlsx`;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setExportMessage(err instanceof Error ? err.message : "No se pudo exportar las solicitudes.");
    } finally {
      setExporting(false);
    }
  }

  async function runDemo(action: "seed" | "clear") {
    setDemoBusy(true);
    setDemoMessage("");
    try {
      if (action === "seed") {
        const result = await adminFetch<{ created: number; existing?: number }>("/api/admin/leads/demo/seed", {
          method: "POST",
        });
        if (result.created === 0) {
          setDemoMessage(
            `Ya hay ${result.existing ?? demoExistingCount} solicitudes demo en la base. No se duplicaron registros.`,
          );
        } else {
          setDemoMessage(`Se cargaron ${result.created} solicitudes de ejemplo. Total demo: ${result.existing ?? "—"}.`);
        }
      } else {
        const result = await adminFetch<{ deleted: number }>("/api/admin/leads/demo", {
          method: "DELETE",
        });
        setDemoMessage(`Se eliminaron ${result.deleted} solicitudes de prueba. Las reales no se modificaron.`);
      }
      setPage(1);
      setListGeneration((g) => g + 1);
      await loadDemoStatus();
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : "Error");
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <section className={t.shell} aria-labelledby="admin-leads-title">
      <header className={`${t.hero} ${t.heroSplit}`}>
        <div>
          <h1 id="admin-leads-title" className={t.heroTitle}>
            Solicitudes
          </h1>
          <p className={t.heroSubtitle}>
            Revisá envíos del formulario público, filtrá por estado, concesionario o fechas y abrí cada solicitud.
          </p>
        </div>
        <dl className={t.statRow} aria-label="Resumen del listado filtrado">
          <div className={t.statItem}>
            <dt>Total (filtro)</dt>
            <dd>{loading ? "…" : total}</dd>
          </div>
          <div className={t.statItem}>
            <dt>En esta página</dt>
            <dd>{loading ? "…" : items.length}</dd>
          </div>
          <div className={t.statItem}>
            <dt>Recibidas</dt>
            <dd>{loading ? "…" : statusCounts.RECEIVED}</dd>
          </div>
          <div className={t.statItem}>
            <dt>En proceso</dt>
            <dd>{loading ? "…" : statusCounts.PROCESSING}</dd>
          </div>
        </dl>
      </header>

      <div className={t.demoBanner} role="region" aria-label="Datos de demostración">
        <p>
          <strong>Solicitudes de ejemplo.</strong> Marcador interno <code>__demo_seed__</code>. Registros demo en base:{" "}
          <strong>{demoExistingCount}</strong>.
          {demoBlockReason === "production" ? (
            <>
              {" "}
              La API está en modo producción (<code>NODE_ENV=production</code>): la carga está bloqueada salvo{" "}
              <code>ALLOW_DEMO_LEADS=true</code> en EasyPanel.
            </>
          ) : null}
        </p>
        {demoEnabled ? (
          <div className={t.demoActions}>
            <button
              type="button"
              className={t.btnSecondary}
              disabled={demoBusy}
              onClick={() => void runDemo("seed")}
            >
              Cargar 18 ejemplos
            </button>
            <button
              type="button"
              className={t.btnDanger}
              disabled={demoBusy || demoExistingCount === 0}
              onClick={() => void runDemo("clear")}
            >
              Limpiar solo demo
            </button>
            {demoMessage ? <span className={t.metricHint}>{demoMessage}</span> : null}
          </div>
        ) : (
          <p className={t.metricHint}>
            Los ejemplos no se cargan automáticamente al desplegar: usá el botón cuando el entorno lo permita. Si el
            contador es mayor a cero, deberían listarse abajo como cualquier solicitud (etiqueta Demo).
          </p>
        )}
      </div>

      <div className={t.filtersCard} aria-busy={loading}>
        <div className={t.filtersCardHead}>
          <h2 className={t.filtersCardTitle}>Filtros</h2>
          <div className={t.filtersHeadActions}>
            {loading ? (
              <span className={t.filtersLoading} role="status">
                Actualizando…
              </span>
            ) : null}
            <button
              type="button"
              className={t.btnSecondary}
              disabled={loading || exporting}
              onClick={() => void runExport()}
            >
              {exporting ? "Generando…" : "Exportar"}
            </button>
          </div>
        </div>
        <div className={`${t.filtersRow} ${t.filtersRowPrimary}`}>
          <label className={t.field}>
            Estado
            <select
              className={t.control}
              value={filters.status}
              onChange={(e) => updateFilter("status", e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className={t.field}>
            Concesionario
            <select
              className={t.control}
              value={filters.dealerId}
              onChange={(e) => updateFilter("dealerId", e.target.value)}
            >
              <option value="">Todos los concesionarios</option>
              {dealerOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className={t.field}>
            Email
            <input
              className={t.control}
              type="email"
              autoComplete="off"
              placeholder="correo@ejemplo.com"
              value={filters.email}
              onChange={(e) => updateFilter("email", e.target.value)}
            />
          </label>
        </div>
        <div className={`${t.filtersRow} ${t.filtersRowSecondary}`}>
          <label className={t.field}>
            Búsqueda general
            <input
              className={t.control}
              placeholder="Texto o número de solicitud…"
              value={filters.q}
              onChange={(e) => updateFilter("q", e.target.value)}
            />
          </label>
          <label className={t.field}>
            Fecha desde
            <input
              className={t.control}
              type="date"
              value={filters.from}
              onChange={(e) => updateFilter("from", e.target.value)}
            />
          </label>
          <label className={t.field}>
            Fecha hasta
            <input
              className={t.control}
              type="date"
              value={filters.to}
              onChange={(e) => updateFilter("to", e.target.value)}
            />
          </label>
        </div>
        {showClearFilters ? (
          <div className={t.filtersActions}>
            <button type="button" className={t.btnGhost} onClick={clearFilters}>
              Limpiar filtros
            </button>
          </div>
        ) : null}
      </div>

      {exportMessage ? (
        <p className={t.error} role="alert">
          {exportMessage}
        </p>
      ) : null}
      {error ? <p className={t.error}>{error}</p> : null}

      <div className={loading && items.length > 0 ? t.listUpdating : undefined} aria-live="polite">
        {!loading && items.length === 0 ? (
          <p className={t.emptyState}>No hay solicitudes que coincidan con los filtros.</p>
        ) : null}

        {items.length > 0 ? (
          <>
            <div className={t.tableDesktopOnly}>
              <div className={t.tableWrap}>
                <table className={t.table}>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Contacto</th>
                      <th scope="col">Email</th>
                      <th scope="col">Teléfono</th>
                      <th scope="col">Fecha</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Form</th>
                      <th scope="col" />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          {item.submissionNumber}
                          {item.isDemo ? (
                            <span className={`${t.badge} ${t.badgeDemo}`} style={{ marginLeft: "0.35rem" }}>
                              Demo
                            </span>
                          ) : null}
                        </td>
                        <td>
                          {item.preview.firstName} {item.preview.lastName}
                        </td>
                        <td>{item.preview.email || "—"}</td>
                        <td>{item.preview.phone || "—"}</td>
                        <td>
                          {new Date(item.submittedAt).toLocaleString("es-AR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                        <td>
                          <span className={`${t.badge} ${leadStatusBadgeClass(item.status)}`}>
                            {leadStatusLabel(item.status)}
                          </span>
                        </td>
                        <td>v{item.publicationVersion}</td>
                        <td>
                          <Link href={`/admin/leads/${item.id}`} className={t.linkAction}>
                            Detalle
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={t.tableMobileOnly}>
              {items.map((item) => (
                <article key={item.id} className={t.leadCard}>
                  <div className={t.leadCardHead}>
                    <div>
                      <p className={t.metricHint}>#{item.submissionNumber}</p>
                      <h2 className={t.leadCardName}>
                        {item.preview.firstName} {item.preview.lastName}
                      </h2>
                      <p className={t.leadCardMeta}>
                        {item.preview.email}
                        {item.preview.phone ? ` · ${item.preview.phone}` : ""}
                      </p>
                    </div>
                    <span className={`${t.badge} ${leadStatusBadgeClass(item.status)}`}>
                      {leadStatusLabel(item.status)}
                    </span>
                  </div>
                  <p className={t.leadCardMeta}>
                    {new Date(item.submittedAt).toLocaleString("es-AR")}
                    {item.isDemo ? (
                      <>
                        {" "}
                        · <span className={`${t.badge} ${t.badgeDemo}`}>Demo</span>
                      </>
                    ) : null}
                  </p>
                  <Link href={`/admin/leads/${item.id}`} className={t.linkAction}>
                    Ver detalle
                  </Link>
                </article>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div className={t.pagination}>
        <button
          type="button"
          className={t.btnSecondary}
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => p - 1)}
        >
          Anterior
        </button>
        <span className={t.metricHint}>
          Página {page} · {total} resultados
        </span>
        <button
          type="button"
          className={t.btnSecondary}
          disabled={page * pageSize >= total || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}