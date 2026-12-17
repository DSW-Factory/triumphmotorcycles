"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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

const EMPTY_FILTERS = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  status: "",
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

  return (
    <section className={styles.leadsSection} aria-labelledby="admin-leads-title">
      <header className={styles.leadsHero}>
        <div>
          <h1 id="admin-leads-title" className={styles.pageTitle}>
            Solicitudes
          </h1>
          <p className={styles.pageSubtitle}>
            Consultá envíos del formulario público, filtrá por contacto o estado y abrí cada solicitud.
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
            <input
              className={styles.input}
              type="date"
              aria-label="Desde"
              value={filters.from}
              onChange={(e) => {
                setPage(1);
                setFilters({ ...filters, from: e.target.value });
              }}
            />
            <input
              className={styles.input}
              type="date"
              aria-label="Hasta"
              value={filters.to}
              onChange={(e) => {
                setPage(1);
                setFilters({ ...filters, to: e.target.value });
              }}
            />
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