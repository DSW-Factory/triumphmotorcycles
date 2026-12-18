"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/api/admin-client";
import { useAdminSession } from "@/components/admin/AdminSessionContext";
import t from "@/components/admin/AdminTriumphPages.module.css";

type MetricsResponse = {
  metrics: {
    totalSubmissions: number;
    monthSubmissions: number;
    publishedForm: { version: number; title: string; publishedAt: string } | null;
    statusCounts: { RECEIVED: number; PROCESSING: number; CLOSED: number };
  };
};

type RecentResponse = {
  items: Array<{
    id: string;
    submissionNumber: number;
    submittedAt: string;
    status: string;
    firstName: string;
    lastName: string;
    email: string;
  }>;
};

function statusLabel(status: string) {
  if (status === "PROCESSING") return "En proceso";
  if (status === "CLOSED") return "Cerrada";
  return "Recibida";
}

function statusBadgeClass(status: string) {
  if (status === "PROCESSING") return t.badgeProcessing;
  if (status === "CLOSED") return t.badgeClosed;
  return t.badgeReceived;
}

export default function AdminDashboardPage() {
  const session = useAdminSession();
  const [metrics, setMetrics] = useState<MetricsResponse["metrics"] | null>(null);
  const [recent, setRecent] = useState<RecentResponse["items"]>([]);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [recentLoading, setRecentLoading] = useState(true);
  const [error, setError] = useState("");

  const welcomeName = session?.name?.trim() || session?.email || "Administrador";

  useEffect(() => {
    let cancelled = false;
    setMetricsLoading(true);
    setRecentLoading(true);
    setError("");

    void adminFetch<MetricsResponse>("/api/admin/dashboard/metrics")
      .then((m) => {
        if (!cancelled) setMetrics(m.metrics);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "No autorizado o API no disponible.");
        }
      })
      .finally(() => {
        if (!cancelled) setMetricsLoading(false);
      });

    void adminFetch<RecentResponse>("/api/admin/dashboard/recent-submissions?limit=8")
      .then((r) => {
        if (!cancelled) setRecent(r.items);
      })
      .catch((err) => {
        if (!cancelled) {
          setError((prev) => prev || (err instanceof Error ? err.message : "No autorizado o API no disponible."));
        }
      })
      .finally(() => {
        if (!cancelled) setRecentLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <p className={t.error}>
        {error}{" "}
        <Link href="/admin/login" className={t.linkAction}>
          Ir a login
        </Link>
      </p>
    );
  }

  const statusCounts = metrics?.statusCounts;

  return (
    <section className={t.shell} aria-labelledby="admin-dashboard-title">
      <header className={t.hero}>
        <div>
          <h1 id="admin-dashboard-title" className={t.heroTitle}>
            Bienvenido, {welcomeName}
          </h1>
          <p className={t.heroSubtitle}>
            Vista general de solicitudes del formulario público y del formulario publicado en el sitio.
          </p>
        </div>
        <div className={t.heroAside}>
          <Link className={t.btnPrimary} href="/admin/leads">
            Ver solicitudes
          </Link>
        </div>
      </header>

      <div className={t.metricGrid}>
        <article className={`${t.metricCard} ${t.metricCardDark}`}>
          <p className={t.metricValue}>{metricsLoading ? "…" : (metrics?.totalSubmissions ?? "—")}</p>
          <p className={t.metricLabel}>Solicitudes totales</p>
          <p className={t.metricHint}>Todas las consultas registradas en el sistema</p>
        </article>
        <article className={t.metricCard}>
          <p className={t.metricValue}>{metricsLoading ? "…" : (metrics?.monthSubmissions ?? "—")}</p>
          <p className={t.metricLabel}>Este mes</p>
          <p className={t.metricHint}>Envíos desde el primer día del mes en curso</p>
        </article>
        <article className={t.metricCard}>
          <p className={t.metricValue}>
            {metricsLoading ? "…" : `v${metrics?.publishedForm?.version ?? "—"}`}
          </p>
          <p className={t.metricLabel}>Formulario publicado</p>
          <p className={t.metricHint}>
            {metrics?.publishedForm?.title?.trim() ? metrics.publishedForm.title : "Sin título en publicación"}
          </p>
        </article>
      </div>

      {!metricsLoading && statusCounts ? (
        <div className={t.panel}>
          <h2 className={t.panelTitle}>Solicitudes por estado</h2>
          <div className={t.statusStrip}>
            <span className={`${t.badge} ${t.badgeReceived}`}>
              Recibidas · {statusCounts.RECEIVED}
            </span>
            <span className={`${t.badge} ${t.badgeProcessing}`}>
              En proceso · {statusCounts.PROCESSING}
            </span>
            <span className={`${t.badge} ${t.badgeClosed}`}>Cerradas · {statusCounts.CLOSED}</span>
          </div>
        </div>
      ) : null}

      <div className={t.panel}>
        <h2 className={t.panelTitle}>Accesos rápidos</h2>
        <div className={t.quickLinks}>
          <Link href="/admin/form" className={t.quickLink}>
            <strong>Formulario</strong>
            <span>Editar campos y publicar cambios al sitio</span>
          </Link>
          <Link href="/admin/leads" className={t.quickLink}>
            <strong>Solicitudes</strong>
            <span>Revisar consultas y abrir cada envío</span>
          </Link>
          <Link href="/admin/users" className={t.quickLink}>
            <strong>Usuarios</strong>
            <span>Administrar accesos al panel</span>
          </Link>
        </div>
      </div>

      <div className={t.panel}>
        <h2 className={t.panelTitle}>Actividad reciente</h2>
        {recentLoading ? (
          <p className={t.emptyState}>Cargando actividad reciente…</p>
        ) : recent.length === 0 ? (
          <p className={t.emptyState}>Todavía no hay solicitudes para mostrar.</p>
        ) : (
          <div className={t.tableWrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Contacto</th>
                  <th scope="col">Email</th>
                  <th scope="col">Estado</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {recent.map((item) => (
                  <tr key={item.id}>
                    <td>{item.submissionNumber}</td>
                    <td>{new Date(item.submittedAt).toLocaleString("es-AR")}</td>
                    <td>
                      {item.firstName} {item.lastName}
                    </td>
                    <td>{item.email || "—"}</td>
                    <td>
                      <span className={`${t.badge} ${statusBadgeClass(item.status)}`}>
                        {statusLabel(item.status)}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/leads/${item.id}`} className={t.linkAction}>
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}