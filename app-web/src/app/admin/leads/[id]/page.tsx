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

  return (
    <section aria-labelledby="lead-detail-title">
      <p className={styles.backNav}>
        <Link href="/admin/leads" className={styles.textLink}>
          ← Volver al listado
        </Link>
      </p>
      <header className={styles.pageHeader}>
        <h1 id="lead-detail-title" className={styles.pageTitle}>
          Solicitud #{data.submissionNumber}
        </h1>
      </header>

      <div className={`${styles.detailPanel} ${styles.detailGrid}`}>
        <DetailRow label="Fecha" value={new Date(data.submittedAt).toLocaleString("es-AR")} />
        <DetailRow label="Estado" value={data.status} />
        <DetailRow label="Versión formulario" value={`v${data.publication.version} — ${data.publication.title}`} />
        <DetailRow label="Consentimiento" value={data.consentAccepted ? "Aceptado" : "No aceptado"} />
      </div>

      <h2 className={styles.sectionTitle}>Respuestas (snapshot)</h2>
      <div className={`${styles.detailPanel} ${styles.detailGrid}`}>
        {ordered.map((answer) => (
          <DetailRow
            key={`${answer.fieldKey}-${answer.fieldLabelSnapshot}`}
            label={answer.fieldLabelSnapshot}
            value={displayValue(answer)}
          />
        ))}
      </div>
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.detailRow}>
      <span className={styles.label}>{label}</span>
      <span>{value}</span>
    </div>
  );
}