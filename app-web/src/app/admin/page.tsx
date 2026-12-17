"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/api/admin-client";
import styles from "./admin.module.css";

type MetricsResponse = {
  metrics: {
    totalSubmissions: number;
    monthSubmissions: number;
    publishedForm: { version: number; title: string; publishedAt: string } | null;
  };
};

type RecentResponse = {
  items: Array<{
    submissionNumber: number;
    submittedAt: string;
    firstName: string;
    lastName: string;
    email: string;
  }>;
};

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<MetricsResponse["metrics"] | null>(null);
  const [recent, setRecent] = useState<RecentResponse["items"]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const [m, r] = await Promise.all([
          adminFetch<MetricsResponse>("/api/admin/dashboard/metrics"),
          adminFetch<RecentResponse>("/api/admin/dashboard/recent-submissions?limit=8"),
        ]);
        setMetrics(m.metrics);
        setRecent(r.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No autorizado o API no disponible.");
      }
    })();
  }, []);

  if (error) {
    return (
      <p className={styles.error}>
        {error} <Link href="/admin/login">Ir a login</Link>
      </p>
    );
  }

  return (
    <section aria-labelledby="admin-dashboard-title">
      <header className={styles.pageHeader}>
        <h1 id="admin-dashboard-title" className={styles.pageTitle}>
          Dashboard
        </h1>
        <p className={styles.pageSubtitle}>Resumen de solicitudes y formulario publicado.</p>
      </header>
      <div className={styles.cardGrid}>
        <article className={styles.card}>
          <p className={styles.metric}>{metrics?.totalSubmissions ?? "—"}</p>
          <p className={styles.label}>Total de solicitudes</p>
        </article>
        <article className={styles.card}>
          <p className={styles.metric}>{metrics?.monthSubmissions ?? "—"}</p>
          <p className={styles.label}>Solicitudes del mes</p>
        </article>
        <article className={styles.card}>
          <p className={styles.metric}>v{metrics?.publishedForm?.version ?? "—"}</p>
          <p className={styles.label}>Formulario publicado</p>
        </article>
      </div>

      <h2 className={styles.sectionTitle}>Envíos recientes</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Fecha</th>
              <th>Contacto</th>
              <th>Email</th>
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 ? (
              <tr>
                <td colSpan={4} className={styles.emptyState}>
                  No hay envíos recientes para mostrar.
                </td>
              </tr>
            ) : (
              recent.map((item) => (
                <tr key={item.submissionNumber}>
                  <td>{item.submissionNumber}</td>
                  <td>{new Date(item.submittedAt).toLocaleString("es-AR")}</td>
                  <td>
                    {item.firstName} {item.lastName}
                  </td>
                  <td>{item.email}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}