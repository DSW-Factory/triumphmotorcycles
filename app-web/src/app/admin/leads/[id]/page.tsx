"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
import { resolveDealerLabel, resolveModelLabel } from "@/lib/leads/lead-option-labels";
import {
  LEAD_STATUS_OPTIONS,
  leadStatusBadgeClass,
  leadStatusLabel,
  type LeadStatusValue,
} from "@/lib/leads/lead-status";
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

export default function AdminLeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<LeadDetailResponse["submission"] | null>(null);
  const [dealerOptions, setDealerOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [error, setError] = useState("");
  const [statusDraft, setStatusDraft] = useState<LeadStatusValue>("RECEIVED");
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const load = useCallback(async () => {
    if (!params.id) return;
    setError("");
    try {
      const [detail, dealers] = await Promise.all([
        adminFetch<LeadDetailResponse>(`/api/admin/leads/${params.id}`),
        adminFetch<{ options: Array<{ label: string; value: string }> }>(
          "/api/admin/leads/filter-options/dealers",
        ).catch(() => ({ options: [] as Array<{ label: string; value: string }> })),
      ]);
      setData(detail.submission);
      setStatusDraft(detail.submission.status as LeadStatusValue);
      setDealerOptions(dealers.options);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveStatus() {
    if (!data) return;
    setStatusBusy(true);
    setStatusMessage("");
    try {
      await adminFetch(`/api/admin/leads/${data.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: statusDraft }),
      });
      setData({ ...data, status: statusDraft });
      setStatusMessage("Estado actualizado.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "No se pudo actualizar el estado.");
    } finally {
      setStatusBusy(false);
    }
  }

  if (error) return <p className={t.error}>{error}</p>;
  if (!data) return <p className={t.loading}>Cargando solicitud…</p>;

  const isDemo = data.source === DEMO_SOURCE;
  const byKey = Object.fromEntries(data.answers.map((a) => [a.fieldKey, a]));
  const ordered = [
    ...PREFERRED_KEYS.filter((k) => byKey[k]).map((k) => byKey[k]!),
    ...data.answers.filter((a) => !PREFERRED_KEYS.includes(a.fieldKey)),
  ];

  const displayValue = (answer: (typeof data.answers)[number]) => {
    if (answer.fieldKey === "modelId") {
      return resolveModelLabel(answer.value);
    }
    if (answer.fieldKey === "dealerId") {
      return resolveDealerLabel(answer.value, dealerOptions);
    }
    return answer.value.trim() ? answer.value : "—";
  };

  const contact = ordered.filter((a) => ["firstName", "lastName", "email", "phone"].includes(a.fieldKey));
  const rest = ordered.filter((a) => !["firstName", "lastName", "email", "phone"].includes(a.fieldKey));

  return (
    <section className={t.shell} aria-labelledby="lead-detail-title">
      <Link href="/admin/leads" className={t.backNavBtn}>
        <span className={t.backNavIcon} aria-hidden="true">
          ←
        </span>
        Volver al listado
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
        <div>
          <span className={`${t.badge} ${leadStatusBadgeClass(data.status)}`}>
            {leadStatusLabel(data.status)}
          </span>
          <div className={t.statusEditor}>
            <label className={t.field}>
              Cambiar estado
              <select
                className={t.control}
                value={statusDraft}
                disabled={statusBusy}
                onChange={(e) => setStatusDraft(e.target.value as LeadStatusValue)}
              >
                {LEAD_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className={t.btnSecondary}
              disabled={statusBusy || statusDraft === data.status}
              onClick={() => void saveStatus()}
            >
              {statusBusy ? "Guardando…" : "Guardar estado"}
            </button>
            {statusMessage ? <p className={t.metricHint}>{statusMessage}</p> : null}
          </div>
        </div>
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
          <p className={t.metricHint}>
            Las solicitudes nuevas ingresan como <strong>Recibida</strong>. El equipo puede pasarlas a{" "}
            <strong>En proceso</strong> o <strong>Cerrada</strong> cuando corresponda.
          </p>
        </article>

        {contact.length > 0 ? (
          <article className={`${t.detailCard} ${t.detailCardEmphasis}`}>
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

        <article className={`${t.detailCard} ${t.detailCardWide} ${t.detailCardEmphasis}`}>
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