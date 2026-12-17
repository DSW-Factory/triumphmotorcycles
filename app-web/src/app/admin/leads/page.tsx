"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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

export default function AdminLeadsPage() {
  const [items, setItems] = useState<LeadsResponse["items"]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    status: "",
    from: "",
    to: "",
    q: "",
  });

  const pageSize = 20;

  useEffect(() => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    for (const [key, value] of Object.entries(filters)) {
      if (value.trim()) params.set(key, value.trim());
    }
    void adminFetch<LeadsResponse>(`/api/admin/leads?${params.toString()}`)
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Error"));
  }, [page, filters]);

  return (
    <section aria-labelledby="admin-leads-title">
      <header className={styles.pageHeader}>
        <h1 id="admin-leads-title" className={styles.pageTitle}>
          Solicitudes
        </h1>
        <p className={styles.pageSubtitle}>Consultá, filtrá y abrí cada envío del formulario público.</p>
      </header>

      <div className={styles.filters}>
        <input className={styles.input} placeholder="Nombre" value={filters.firstName} onChange={(e) => setFilters({ ...filters, firstName: e.target.value })} />
        <input className={styles.input} placeholder="Apellido" value={filters.lastName} onChange={(e) => setFilters({ ...filters, lastName: e.target.value })} />
        <input className={styles.input} placeholder="Email" value={filters.email} onChange={(e) => setFilters({ ...filters, email: e.target.value })} />
        <input className={styles.input} placeholder="Teléfono" value={filters.phone} onChange={(e) => setFilters({ ...filters, phone: e.target.value })} />
        <input className={styles.input} placeholder="Estado" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} />
        <input className={styles.input} type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
        <input className={styles.input} type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
        <input className={styles.input} placeholder="Búsqueda general" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}

      <p className={`${styles.label} ${styles.metaLine}`}>{total} resultados</p>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Fecha</th>
              <th>Contacto</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Versión</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={8} className={styles.emptyState}>
                  No hay solicitudes que coincidan con los filtros.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td>{item.submissionNumber}</td>
                  <td>{new Date(item.submittedAt).toLocaleString("es-AR")}</td>
                  <td>
                    {item.preview.firstName} {item.preview.lastName}
                  </td>
                  <td>{item.preview.email}</td>
                  <td>{item.preview.phone}</td>
                  <td>v{item.publicationVersion}</td>
                  <td>{item.status}</td>
                  <td>
                    <Link className={styles.rowAction} href={`/admin/leads/${item.id}`}>
                      Ver
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.pagination}>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonSecondary}`}
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Anterior
        </button>
        <span className={styles.label}>Página {page}</span>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonSecondary}`}
          disabled={page * pageSize >= total}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}