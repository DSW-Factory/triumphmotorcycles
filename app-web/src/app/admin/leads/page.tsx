"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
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

type LeadFilters = {
  status: string;
  dealerId: string;
  emailFrom: string;
  emailTo: string;
  from: string;
  to: string;
  q: string;
};

const EMPTY_FILTERS: LeadFilters = {
  status: "",
  dealerId: "",
  emailFrom: "",
  emailTo: "",
  from: "",
  to: "",
  q: "",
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
  const [draftFilters, setDraftFilters] = useState<LeadFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<LeadFilters>(EMPTY_FILTERS);
  const [dealerOptions, setDealerOptions] = useState<DealerOptionsResponse["options"]>([]);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoExistingCount, setDemoExistingCount] = useState(0);
  const [demoBlockReason, setDemoBlockReason] = useState<"production" | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoMessage, setDemoMessage] = useState("");
  const [listGeneration, setListGeneration] = useState(0);

  const pageSize = 20;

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
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    for (const [key, value] of Object.entries(appliedFilters)) {
      if (value.trim()) params.set(key, value.trim());
    }
    setLoading(true);
    setError("");
    void adminFetch<LeadsResponse>(`/api/admin/leads?${params.toString()}`)
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Error"))
      .finally(() => setLoading(false));
  }, [page, appliedFilters, listGeneration]);

  const hasAppliedFilters = Object.values(appliedFilters).some((v) => v.trim().length > 0);
  const hasDraftChanges = JSON.stringify(draftFilters) !== JSON.stringify(appliedFilters);

  function applyFilters() {
    setPage(1);
    setAppliedFilters({ ...draftFilters });
  }

  function clearFilters() {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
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

      <div className={t.filtersCard}>
        <h2 className={t.filtersCardTitle}>Filtros</h2>
        <div className={`${t.filtersRow} ${t.filtersRowPrimary}`}>
          <label className={t.field}>
            Estado
            <select
              className={t.control}
              value={draftFilters.status}
              onChange={(e) => setDraftFilters({ ...draftFilters, status: e.target.value })}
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
              value={draftFilters.dealerId}
              onChange={(e) => setDraftFilters({ ...draftFilters, dealerId: e.target.value })}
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
            Email desde
            <input
              className={t.control}
              type="text"
              inputMode="email"
              autoComplete="off"
              placeholder="ej. a@…"
              value={draftFilters.emailFrom}
              onChange={(e) => setDraftFilters({ ...draftFilters, emailFrom: e.target.value })}
            />
          </label>
          <label className={t.field}>
            Email hasta
            <input
              className={t.control}
              type="text"
              inputMode="email"
              autoComplete="off"
              placeholder="ej. z@…"
              value={draftFilters.emailTo}
              onChange={(e) => setDraftFilters({ ...draftFilters, emailTo: e.target.value })}
            />
          </label>
        </div>
        <div className={`${t.filtersRow} ${t.filtersRowSecondary}`}>
          <label className={t.field}>
            Búsqueda general
            <input
              className={t.control}
              placeholder="Texto o número de solicitud…"
              value={draftFilters.q}
              onChange={(e) => setDraftFilters({ ...draftFilters, q: e.target.value })}
            />
          </label>
          <label className={t.field}>
            Fecha desde
            <input
              className={t.control}
              type="date"
              value={draftFilters.from}
              onChange={(e) => setDraftFilters({ ...draftFilters, from: e.target.value })}
            />
          </label>
          <label className={t.field}>
            Fecha hasta
            <input
              className={t.control}
              type="date"
              value={draftFilters.to}
              onChange={(e) => setDraftFilters({ ...draftFilters, to: e.target.value })}
            />
          </label>
        </div>
        <div className={t.filtersActions}>
          <button
            type="button"
            className={t.btnPrimary}
            disabled={!hasDraftChanges}
            onClick={applyFilters}
          >
            Aplicar filtros
          </button>
          <button
            type="button"
            className={t.btnSecondary}
            disabled={!hasAppliedFilters && !hasDraftChanges}
            onClick={clearFilters}
          >
            Limpiar filtros
          </button>
        </div>
      </div>

      {error ? <p className={t.error}>{error}</p> : null}

      {loading ? <p className={t.loading}>Cargando solicitudes…</p> : null}

      {!loading && items.length === 0 ? (
        <p className={t.emptyState}>No hay solicitudes que coincidan con los filtros.</p>
      ) : null}

      {!loading && items.length > 0 ? (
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

          <div className={t.tableMobileOnly} aria-hidden={loading}>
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