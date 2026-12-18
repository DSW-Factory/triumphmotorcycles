"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
import t from "@/components/admin/AdminTriumphPages.module.css";

const DEMO_SOURCE = "__demo_seed__";

type LeadDetailResponse = {
  submission: {
    id: string;
    submissionNumber: number;
    submittedAt: string;
    status: string;
    source: string | null;
    consentAccepted: boolean;
    consentText: string | null;
    publication: { version: number; title: string };
    answers: Array<{
      fieldKey: string;
      fieldLabelSnapshot: string;
      fieldTypeSnapshot: string;
      value: string;
    }>;
  };
};

const PREFERRED_KEYS = [
  "firstName",
  "lastName",
  "phone",
  "email",
  "modelId",
  "dealerId",
  "message",
];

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

export default function AdminLeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<LeadDetailResponse["submission"] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params.id) return;
    void adminFetch<LeadDetailResponse>(`/api/admin/leads/${params.id}`)
      .then((res) => setData(res.submission))
      .catch((err) => setError(err instanceof Error ? err.message : "Error"));
  }, [params.id]);

  if (error) return <p className={t.error}>{error}</p>;
  if (!data) return <p className={t.loading}>Cargando solicitud…</p>;

  const isDemo = data.source === DEMO_SOURCE;
  const byKey = Object.fromEntries(data.answers.map((a) => [a.fieldKey, a]));
  const ordered = [
    ...PREFERRED_KEYS.filter((k) => byKey[k]).map((k) => byKey[k]!),
    ...data.answers.filter((a) => !PREFERRED_KEYS.includes(a.fieldKey)),
  ];

  const displayValue = (answer: (typeof data.answers)[number]) => {
    if (answer.fieldKey === "modelId" || answer.fieldKey === "dealerId") {
      return answer.value ? `${answer.value}` : "—";
    }
    return answer.value || "—";
  };

  const contact = ordered.filter((a) => ["firstName", "lastName", "email", "phone"].includes(a.fieldKey));
  const rest = ordered.filter((a) => !["firstName", "lastName", "email", "phone"].includes(a.fieldKey));

  return (
    <section className={t.shell} aria-labelledby="lead-detail-title">
      <Link href="/admin/leads" className={t.backLink}>
        ← Volver al listado
      </Link>

      <header className={`${t.hero} ${t.heroSplit}`}>
        <div>
          <p className={t.metricHint}>Solicitud</p>
          <h1 id="lead-detail-title" className={t.heroTitle}>
            #{data.submissionNumber}
            {isDemo ? (
              <span className={`${t.badge} ${t.badgeDemo}`} style={{ marginLeft: "0.5rem", verticalAlign: "middle" }}>
                Demo
              </span>
            ) : null}
          </h1>
          <p className={t.heroSubtitle}>
            {new Date(data.submittedAt).toLocaleString("es-AR", {
              dateStyle: "full",
              timeStyle: "short",
            })}
          </p>
        </div>
        <span className={`${t.badge} ${statusBadgeClass(data.status)}`}>{statusLabel(data.status)}</span>
      </header>

      <div className={t.detailGrid}>
        <article className={t.detailCard}>
          <h2 className={t.panelTitle}>Resumen</h2>
          <dl className={t.detailDl}>
            <DetailTerm
              label="Versión formulario"
              value={`v${data.publication.version} — ${data.publication.title}`}
            />
            <DetailTerm label="Consentimiento" value={data.consentAccepted ? "Aceptado" : "No aceptado"} />
          </dl>
        </article>

        {contact.length > 0 ? (
          <article className={t.detailCard}>
            <h2 className={t.panelTitle}>Contacto</h2>
            <dl className={t.detailDl}>
              {contact.map((answer) => (
                <DetailTerm
                  key={`${answer.fieldKey}-${answer.fieldLabelSnapshot}`}
                  label={answer.fieldLabelSnapshot}
                  value={displayValue(answer)}
                />
              ))}
            </dl>
          </article>
        ) : null}

        <article className={`${t.detailCard} ${t.detailCardWide}`}>
          <h2 className={t.panelTitle}>Respuestas (snapshot)</h2>
          <dl className={t.detailDl}>
            {(rest.length > 0 ? rest : ordered).map((answer) => (
              <DetailTerm
                key={`${answer.fieldKey}-${answer.fieldLabelSnapshot}`}
                label={answer.fieldLabelSnapshot}
                value={displayValue(answer)}
              />
            ))}
          </dl>
        </article>
      </div>
    </section>
  );
}

function DetailTerm({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}