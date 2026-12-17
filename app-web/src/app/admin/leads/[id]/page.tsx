"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
import styles from "../../admin.module.css";

type LeadDetailResponse = {
  submission: {
    id: string;
    submissionNumber: number;
    submittedAt: string;
    status: string;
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

  if (error) return <p className={styles.error}>{error}</p>;
  if (!data) return <p className={styles.loadingBlock}>Cargando solicitud…</p>;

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
    <section className={styles.leadsDetailSection} aria-labelledby="lead-detail-title">
      <p className={styles.backNav}>
        <Link href="/admin/leads" className={styles.textLink}>
          ← Volver al listado
        </Link>
      </p>
      <header className={styles.leadsDetailHero}>
        <div>
          <p className={styles.leadsDetailEyebrow}>Solicitud</p>
          <h1 id="lead-detail-title" className={styles.pageTitle}>
            #{data.submissionNumber}
          </h1>
          <p className={styles.pageSubtitle}>
            {new Date(data.submittedAt).toLocaleString("es-AR", {
              dateStyle: "full",
              timeStyle: "short",
            })}
          </p>
        </div>
        <span
          className={`${styles.leadsStatus} ${styles[`leadsStatus_${data.status}`] ?? styles.leadsStatus_RECEIVED}`}
        >
          {data.status === "PROCESSING" ? "En proceso" : data.status === "CLOSED" ? "Cerrada" : "Recibida"}
        </span>
      </header>

      <div className={styles.leadsDetailGrid}>
        <article className={styles.leadsDetailCard}>
          <h2 className={styles.leadsDetailCardTitle}>Resumen</h2>
          <dl className={styles.leadsDetailDl}>
            <DetailTerm label="Versión formulario" value={`v${data.publication.version} — ${data.publication.title}`} />
            <DetailTerm
              label="Consentimiento"
              value={data.consentAccepted ? "Aceptado" : "No aceptado"}
            />
          </dl>
        </article>

        {contact.length > 0 ? (
          <article className={styles.leadsDetailCard}>
            <h2 className={styles.leadsDetailCardTitle}>Contacto</h2>
            <dl className={styles.leadsDetailDl}>
              {contact.map((answer) => (
                <DetailTerm
                  key={`${answer.fieldKey}-${answer.fieldLabelSnapshot}`}
                  label={answer.fieldLabelSnapshot}
                  value={displayValue(answer)}
                  highlight={answer.fieldKey === "email" || answer.fieldKey === "phone"}
                />
              ))}
            </dl>
          </article>
        ) : null}

        <article className={`${styles.leadsDetailCard} ${styles.leadsDetailCardWide}`}>
          <h2 className={styles.leadsDetailCardTitle}>Respuestas (snapshot)</h2>
          <dl className={styles.leadsDetailDl}>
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

function DetailTerm({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className={styles.leadsDetailRow}>
      <dt>{label}</dt>
      <dd className={highlight ? styles.leadsDetailValueEmphasis : undefined}>{value}</dd>
    </div>
  );
}
