"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
import styles from "../admin.module.css";

type LeadsResponse = {
  items: Array<{
    id: string;
    submissionNumber: number;
    submittedAt: string;
    status: string;
    publicationVersion: number;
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

const EMPTY_FILTERS = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  status: "",
  dealerId: "",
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
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [dealerOptions, setDealerOptions] = useState<DealerOptionsResponse["options"]>([]);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoMessage, setDemoMessage] = useState("");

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

  useEffect(() => {
    void loadDealers();
    void adminFetch<{ ok: boolean; enabled: boolean }>("/api/admin/leads/demo/status")
      .then((data) => setDemoEnabled(data.enabled))
      .catch(() => setDemoEnabled(false));
  }, [loadDealers]);

  useEffect(() => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    for (const [key, value] of Object.entries(filters)) {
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
  }, [page, filters]);

  const hasFilters = Object.values(filters).some((v) => v.trim().length > 0);

  const dateRangeLabel = useMemo(() => {
    if (filters.from && filters.to) return `${filters.from} → ${filters.to}`;
    if (filters.from) return `Desde ${filters.from}`;
    if (filters.to) return `Hasta ${filters.to}`;
    return "";
  }, [filters.from, filters.to]);

  async function runDemo(action: "seed" | "clear") {
    setDemoBusy(true);
    setDemoMessage("");
    try {
      if (action === "seed") {
        const result = await adminFetch<{ created: number }>("/api/admin/leads/demo/seed", {
          method: "POST",
        });
        setDemoMessage(`Se cargaron ${result.created} solicitudes de prueba.`);
      } else {
        const result = await adminFetch<{ deleted: number }>("/api/admin/leads/demo", {
          method: "DELETE",
        });
        setDemoMessage(`Se eliminaron ${result.deleted} solicitudes de prueba.`);
      }
      setPage(1);
      setFilters({ ...filters });
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : "Error");
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <section className={styles.leadsSection} aria-labelledby="admin-leads-title">
      <header className={styles.leadsHero}>
        <div>
          <h1 id="admin-leads-title" className={styles.pageTitle}>
            Solicitudes
          </h1>
          <p className={styles.pageSubtitle}>
            Consultá envíos del formulario público, filtrá por contacto, concesionario o fecha y abrí cada solicitud.
          </p>
        </div>
        <dl className={styles.leadsStats} aria-label="Resumen de la página actual">
          <div>
            <dt>Total (filtro)</dt>
            <dd>{loading ? "…" : total}</dd>
          </div>
          <div>
            <dt>En esta página</dt>
            <dd>{loading ? "…" : items.length}</dd>
          </div>
          <div>
            <dt>Recibidas</dt>
            <dd>{loading ? "…" : statusCounts.RECEIVED}</dd>
          </div>
          <div>
            <dt>En proceso</dt>
            <dd>{loading ? "…" : statusCounts.PROCESSING}</dd>
          </div>
        </dl>
      </header>

      {demoEnabled ? (
        <div className={styles.leadsDemoTools}>
          <p className={styles.label}>
            Datos de prueba (solo desarrollo). Las solicitudes demo no se crean en producción.
          </p>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonSecondary}`}
            disabled={demoBusy}
            onClick={() => void runDemo("seed")}
          >
            Cargar ejemplos
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonDanger}`}
            disabled={demoBusy}
            onClick={() => void runDemo("clear")}
          >
            Limpiar ejemplos
          </button>
          {demoMessage ? <p className={styles.label}>{demoMessage}</p> : null}
        </div>
      ) : null}

      <div className={styles.leadsToolbar}>
        <div className={styles.leadsSearchRow}>
          <label className={styles.leadsSearchLabel}>
            <span className={styles.srOnly}>Búsqueda general</span>
            <input
              className={`${styles.input} ${styles.leadsSearchInput}`}
              placeholder="Buscar en solicitudes…"
              value={filters.q}
              onChange={(e) => {
                setPage(1);
                setFilters({ ...filters, q: e.target.value });
              }}
            />
          </label>
          <select
            className={`${styles.input} ${styles.leadsStatusSelect}`}
            value={filters.status}
            onChange={(e) => {
              setPage(1);
              setFilters({ ...filters, status: e.target.value });
            }}
            aria-label="Filtrar por estado"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            className={`${styles.input} ${styles.leadsStatusSelect}`}
            value={filters.dealerId}
            onChange={(e) => {
              setPage(1);
              setFilters({ ...filters, dealerId: e.target.value });
            }}
            aria-label="Filtrar por concesionario"
          >
            <option value="">Todos los concesionarios</option>
            {dealerOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {hasFilters ? (
            <button
              type="button"
              className={`${styles.button} ${styles.buttonSecondary} ${styles.leadsClearBtn}`}
              onClick={() => {
                setPage(1);
                setFilters(EMPTY_FILTERS);
              }}
            >
              Limpiar filtros
            </button>
          ) : null}
        </div>

        {dateRangeLabel ? (
          <p className={styles.label} role="status">
            Rango de fechas: {dateRangeLabel}
          </p>
        ) : null}

        <details className={styles.leadsFiltersDetails}>
          <summary>Filtros avanzados</summary>
          <div className={styles.leadsFiltersGrid}>
            <input
              className={styles.input}
              placeholder="Nombre"
              value={filters.firstName}
              onChange={(e) => {
                setPage(1);
                setFilters({ ...filters, firstName: e.target.value });
              }}
            />
            <input
              className={styles.input}
              placeholder="Apellido"
              value={filters.lastName}
              onChange={(e) => {
                setPage(1);
                setFilters({ ...filters, lastName: e.target.value });
              }}
            />
            <input
              className={styles.input}
              placeholder="Email"
              value={filters.email}
              onChange={(e) => {
                setPage(1);
                setFilters({ ...filters, email: e.target.value });
              }}
            />
            <input
              className={styles.input}
              placeholder="Teléfono"
              value={filters.phone}
              onChange={(e) => {
                setPage(1);
                setFilters({ ...filters, phone: e.target.value });
              }}
            />
            <div className={styles.leadsDateFilters}>
              <label>
                Desde
                <input
                  className={styles.input}
                  type="date"
                  value={filters.from}
                  onChange={(e) => {
                    setPage(1);
                    setFilters({ ...filters, from: e.target.value });
                  }}
                />
              </label>
              <label>
                Hasta
                <input
                  className={styles.input}
                  type="date"
                  value={filters.to}
                  onChange={(e) => {
                    setPage(1);
                    setFilters({ ...filters, to: e.target.value });
                  }}
                />
              </label>
            </div>
          </div>
        </details>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}

      <ul className={styles.leadsList} aria-busy={loading}>
        {!loading && items.length === 0 ? (
          <li className={styles.leadsEmpty}>No hay solicitudes que coincidan con los filtros.</li>
        ) : (
          items.map((item) => (
            <li key={item.id}>
              <article className={styles.leadsCard}>
                <div className={styles.leadsCardMain}>
                  <p className={styles.leadsCardId}>#{item.submissionNumber}</p>
                  <h2 className={styles.leadsCardName}>
                    {item.preview.firstName} {item.preview.lastName}
                  </h2>
                  <p className={styles.leadsCardMeta}>
                    <span>{item.preview.email}</span>
                    {item.preview.phone ? <span>{item.preview.phone}</span> : null}
                  </p>
                </div>
                <div className={styles.leadsCardAside}>
                  <time className={styles.leadsCardDate} dateTime={item.submittedAt}>
                    {new Date(item.submittedAt).toLocaleString("es-AR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                  <span className={styles.leadsVersion}>v{item.publicationVersion}</span>
                  <StatusBadge status={item.status} />
                  <Link className={styles.leadsCardAction} href={`/admin/leads/${item.id}`}>
                    Ver detalle
                  </Link>
                </div>
              </article>
            </li>
          ))
        )}
      </ul>

      <div className={styles.leadsPagination}>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonSecondary}`}
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => p - 1)}
        >
          Anterior
        </button>
        <span className={styles.label}>
          Página {page} · {total} resultados
        </span>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonSecondary}`}
          disabled={page * pageSize >= total || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  const label =
    status === "PROCESSING" ? "En proceso" : status === "CLOSED" ? "Cerrada" : "Recibida";
  return (
    <span className={`${styles.leadsStatus} ${styles[`leadsStatus_${status}`] ?? ""}`}>{label}</span>
  );
}