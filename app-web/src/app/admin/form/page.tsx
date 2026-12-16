"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
import styles from "../admin.module.css";

type DraftField = {
  id: string;
  key: string;
  label: string;
  required: boolean;
  enabled: boolean;
  position: number;
  type: string;
};

type DraftResponse = {
  draft: {
    title: string;
    description: string;
    submitButtonText: string;
    fields: DraftField[];
  };
};

export default function AdminFormPage() {
  const [draft, setDraft] = useState<DraftResponse["draft"] | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);

  async function loadDraft() {
    const data = await adminFetch<DraftResponse>("/api/admin/form/draft");
    setDraft(data.draft);
  }

  useEffect(() => {
    void loadDraft().catch((err) => setError(err instanceof Error ? err.message : "Error"));
  }, []);

  async function saveMeta() {
    if (!draft) return;
    await adminFetch("/api/admin/form/draft", {
      method: "PUT",
      body: JSON.stringify({
        title: draft.title,
        description: draft.description,
        submitButtonText: draft.submitButtonText,
        successMessage: "Recibimos tu consulta.",
        errorMessage: "No pudimos enviar tu consulta.",
        consentLabel:
          "Leí y acepto la política de privacidad y el tratamiento de mis datos para esta consulta.",
        consentRequired: false,
        consentHelperText:
          "Enlaces a política de privacidad y textos legales pendientes de aprobación por Triumph Argentina.",
        requiredFieldsHint: "Los campos marcados con * son obligatorios.",
      }),
    });
    setStatus("Borrador guardado.");
  }

  async function publish() {
    if (!confirm("¿Publicar los cambios del borrador? El formulario público se actualizará de inmediato.")) {
      return;
    }
    await adminFetch("/api/admin/form/publish", { method: "POST", body: "{}" });
    setStatus("Formulario publicado.");
  }

  async function reorder(nextIds: string[]) {
    await adminFetch("/api/admin/form/fields/reorder", {
      method: "PUT",
      body: JSON.stringify({ orderedFieldIds: nextIds }),
    });
    await loadDraft();
  }

  if (error) {
    return <p className={styles.error}>{error}</p>;
  }

  if (!draft) {
    return <p>Cargando formulario…</p>;
  }

  const fields = [...draft.fields].sort((a, b) => a.position - b.position);

  return (
    <section aria-labelledby="admin-form-title">
      <h1 id="admin-form-title">Formulario</h1>
      <div className={styles.formStack}>
        <label>
          Título
          <input
            className={styles.input}
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </label>
        <label>
          Descripción
          <textarea
            className={styles.input}
            rows={3}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          />
        </label>
        <label>
          Texto del botón
          <input
            className={styles.input}
            value={draft.submitButtonText}
            onChange={(e) => setDraft({ ...draft, submitButtonText: e.target.value })}
          />
        </label>
        <ActionButtons onSave={saveMeta} onPublish={publish} />
      </div>

      <h2>Campos (arrastrá para reordenar)</h2>
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
        {fields.map((field) => (
          <li
            key={field.id}
            draggable
            onDragStart={() => setDraggingId(field.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (!draggingId || draggingId === field.id) return;
              const ids = fields.map((f) => f.id);
              const from = ids.indexOf(draggingId);
              const to = ids.indexOf(field.id);
              ids.splice(from, 1);
              ids.splice(to, 0, draggingId);
              void reorder(ids);
              setDraggingId(null);
            }}
            style={{ border: "1px solid #dcdcdc", padding: "0.75rem", cursor: "grab" }}
          >
            <strong>{field.label}</strong> ({field.key}) — {field.type}{" "}
            {field.required ? "obligatorio" : "opcional"} {field.enabled ? "" : "(desactivado)"}
          </li>
        ))}
      </ul>
      {status ? <p>{status}</p> : null}
    </section>
  );
}

function ActionButtons({ onSave, onPublish }: { onSave: () => Promise<void>; onPublish: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <ButtonRow>
      <button
        className={`${styles.button} ${styles.buttonSecondary}`}
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void onSave().finally(() => setBusy(false));
        }}
      >
        Guardar borrador
      </button>
      <button
        className={styles.button}
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void onPublish().finally(() => setBusy(false));
        }}
      >
        Publicar cambios
      </button>
    </ButtonRow>
  );
}

function ButtonRow({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>{children}</div>;
}