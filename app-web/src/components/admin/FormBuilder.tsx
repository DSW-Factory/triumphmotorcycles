"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminFetch, fetchApiHealth } from "@/lib/api/admin-client";
import styles from "@/app/admin/admin.module.css";

const FIELD_TYPES = [
  "TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "TEXTAREA",
  "SELECT",
  "RADIO",
  "CHECKBOX",
  "DATE",
] as const;

type FieldType = (typeof FIELD_TYPES)[number];

type FieldOption = {
  label: string;
  value: string;
  position: number;
  enabled: boolean;
};

type DraftField = {
  id: string;
  key: string;
  label: string;
  placeholder: string | null;
  description: string | null;
  type: FieldType;
  required: boolean;
  enabled: boolean;
  position: number;
  validationConfig: Record<string, unknown> | null;
  options: FieldOption[];
};

type Draft = {
  title: string;
  description: string;
  submitButtonText: string;
  successMessage: string;
  errorMessage: string;
  consentLabel: string | null;
  consentRequired: boolean;
  consentHelperText: string | null;
  requiredFieldsHint: string;
  fields: DraftField[];
};

const emptyField = (position: number): Partial<DraftField> => ({
  key: `campo_${Date.now()}`,
  label: "Nuevo campo",
  placeholder: "",
  description: "",
  type: "TEXT",
  required: false,
  enabled: true,
  position,
  validationConfig: {},
  options: [],
});

export function FormBuilder() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const runMutation = useCallback(async (fn: () => Promise<void>, okMessage: string) => {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await fn();
      setStatus(okMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error de API");
    } finally {
      setBusy(false);
    }
  }, []);

  const loadDraft = useCallback(async () => {
    const data = await adminFetch<{ draft: Draft; bootstrap?: { source: string } }>(
      "/api/admin/form/draft",
    );
    setDraft(data.draft);
    setSelectedId((current) => current ?? data.draft.fields[0]?.id ?? null);
    if (data.bootstrap?.source === "from_publication") {
      setStatus("Se recuperó el borrador desde la última versión publicada (los datos publicados no cambiaron).");
    } else if (data.bootstrap?.source === "default") {
      setStatus("Se creó un borrador inicial. Revisá la configuración antes de publicar.");
    }
  }, []);

  useEffect(() => {
    void loadDraft().catch(async (err) => {
      const message = err instanceof Error ? err.message : "Error";
      const health = await fetchApiHealth();
      if (health && health.build?.formDraftBootstrap !== true) {
        setError(
          `${message} La API en ejecución no reporta formDraftBootstrap en /health; reconstruí EasyPanel desde main.`,
        );
        return;
      }
      if (health?.build?.commit) {
        setError(`${message} (API build commit: ${health.build.commit})`);
        return;
      }
      setError(message);
    });
  }, [loadDraft]);

  const fields = useMemo(
    () => (draft ? [...draft.fields].sort((a, b) => a.position - b.position) : []),
    [draft],
  );
  const selected = fields.find((f) => f.id === selectedId) ?? null;

  async function saveMeta() {
    if (!draft) return;
    await runMutation(async () => {
      await adminFetch("/api/admin/form/draft", {
        method: "PUT",
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          submitButtonText: draft.submitButtonText,
          successMessage: draft.successMessage,
          errorMessage: draft.errorMessage,
          consentLabel: draft.consentLabel,
          consentRequired: draft.consentRequired,
          consentHelperText: draft.consentHelperText,
          requiredFieldsHint: draft.requiredFieldsHint,
        }),
      });
    }, "Borrador guardado.");
  }

  async function saveField(field: DraftField) {
    await runMutation(async () => {
      await adminFetch("/api/admin/form/fields", {
        method: "POST",
        body: JSON.stringify({
          id: field.id,
          key: field.key,
          label: field.label,
          placeholder: field.placeholder,
          description: field.description,
          type: field.type,
          required: field.required,
          enabled: field.enabled,
          position: field.position,
          validationConfig: field.validationConfig ?? {},
          options: field.options.map((opt, index) => ({
            label: opt.label,
            value: opt.value,
            position: index,
            enabled: opt.enabled,
          })),
        }),
      });
      await loadDraft();
    }, `Campo «${field.label}» guardado en borrador.`);
  }

  async function createField() {
    const next = emptyField(fields.length);
    await runMutation(async () => {
      await adminFetch("/api/admin/form/fields", {
        method: "POST",
        body: JSON.stringify({
          key: next.key,
          label: next.label,
          placeholder: next.placeholder,
          description: next.description,
          type: next.type,
          required: next.required,
          enabled: next.enabled,
          position: next.position,
          validationConfig: {},
          options: [],
        }),
      });
      await loadDraft();
    }, "Campo creado.");
  }

  async function deleteField(field: DraftField) {
    if (
      !confirm(
        `¿Eliminar el campo «${field.label}» (${field.key})? Las solicitudes históricas conservan sus snapshots.`,
      )
    ) {
      return;
    }
    await runMutation(async () => {
      await adminFetch(`/api/admin/form/fields/${field.id}`, { method: "DELETE" });
      if (selectedId === field.id) setSelectedId(null);
      await loadDraft();
    }, "Campo eliminado del borrador.");
  }

  async function reorder(nextIds: string[]) {
    setError("");
    try {
      await adminFetch("/api/admin/form/fields/reorder", {
        method: "PUT",
        body: JSON.stringify({ orderedFieldIds: nextIds }),
      });
      await loadDraft();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo reordenar.");
      await loadDraft();
    }
  }

  async function publish() {
    if (
      !confirm(
        "¿Publicar una nueva versión del formulario?\n\nEl sitio público usará esta configuración sin redeploy.",
      )
    ) {
      return;
    }
    await runMutation(async () => {
      await adminFetch("/api/admin/form/publish", { method: "POST" });
    }, "Nueva versión publicada.");
  }

  if (!draft) {
    return error ? <p className={styles.error}>{error}</p> : <p className={styles.loadingBlock}>Cargando formulario…</p>;
  }

  return (
    <section aria-labelledby="admin-form-title">
      <header className={styles.pageHeader}>
        <h1 id="admin-form-title" className={styles.pageTitle}>
          Formulario
        </h1>
        <p className={styles.pageSubtitle}>Editá el borrador, los campos y publicá una nueva versión al sitio.</p>
      </header>

      <Box className={styles.builderGrid}>
        <Box className={styles.panelCard}>
          <h2>Configuración general</h2>
          <Box className={styles.formStack}>
            <LabelInput label="Título" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
            <LabelTextarea
              label="Descripción"
              value={draft.description}
              onChange={(v) => setDraft({ ...draft, description: v })}
            />
            <LabelInput
              label="Texto del botón"
              value={draft.submitButtonText}
              onChange={(v) => setDraft({ ...draft, submitButtonText: v })}
            />
            <LabelInput
              label="Mensaje de éxito"
              value={draft.successMessage}
              onChange={(v) => setDraft({ ...draft, successMessage: v })}
            />
            <LabelInput
              label="Mensaje de error"
              value={draft.errorMessage}
              onChange={(v) => setDraft({ ...draft, errorMessage: v })}
            />
            <LabelInput
              label="Texto de consentimiento"
              value={draft.consentLabel ?? ""}
              onChange={(v) => setDraft({ ...draft, consentLabel: v || null })}
            />
            <label className={styles.checkRow}>
              <input
                type="checkbox"
                checked={draft.consentRequired}
                onChange={(e) => setDraft({ ...draft, consentRequired: e.target.checked })}
              />
              Consentimiento obligatorio
            </label>
            <LabelTextarea
              label="Ayuda de privacidad"
              value={draft.consentHelperText ?? ""}
              onChange={(v) => setDraft({ ...draft, consentHelperText: v || null })}
            />
            <LabelInput
              label="Hint de obligatorios"
              value={draft.requiredFieldsHint}
              onChange={(v) => setDraft({ ...draft, requiredFieldsHint: v })}
            />
          </Box>
          <Box className={styles.actionsRow}>
            <button
              type="button"
              className={`${styles.button} ${styles.buttonSecondary}`}
              disabled={busy}
              onClick={() => void saveMeta()}
            >
              Guardar borrador
            </button>
            <button type="button" className={styles.button} disabled={busy} onClick={() => void publish()}>
              Publicar cambios
            </button>
          </Box>
        </Box>

        <Box className={styles.panelCard}>
          <Box className={styles.rowBetween}>
            <h2>Campos</h2>
            <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => void createField()}>
              + Crear campo
            </button>
          </Box>
          <ul className={styles.fieldList}>
            {fields.map((field) => (
              <li
                key={field.id}
                className={`${styles.fieldItem} ${selectedId === field.id ? styles.fieldItemActive : ""} ${!field.enabled ? styles.fieldItemDisabled : ""}`}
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
              >
                <button type="button" className={styles.fieldPick} onClick={() => setSelectedId(field.id)}>
                  <span className={styles.dragHandle} aria-hidden="true">
                    ⋮⋮
                  </span>
                  <span>
                    <strong>{field.label}</strong>
                    <span className={styles.label}> ({field.key})</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Box>

        <Box className={styles.panelCard}>
          <h2>Editar campo</h2>
          {!selected ? (
            <p className={styles.label}>Seleccioná un campo de la lista.</p>
          ) : (
            <FieldEditor
              field={selected}
              onChange={(next) => {
                setDraft({
                  ...draft,
                  fields: draft.fields.map((f) => (f.id === next.id ? next : f)),
                });
              }}
              onSave={() => {
                const current = draft.fields.find((f) => f.id === selected.id);
                if (current) void saveField(current);
              }}
              onDelete={() => void deleteField(selected)}
            />
          )}
        </Box>
      </Box>

      {error ? <p className={styles.error}>{error}</p> : null}
      {status ? <p className={styles.statusOk}>{status}</p> : null}
      {busy ? <p className={styles.loadingBlock} aria-live="polite">Guardando…</p> : null}
    </section>
  );
}

function FieldEditor({
  field,
  onChange,
  onSave,
  onDelete,
}: {
  field: DraftField;
  onChange: (field: DraftField) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const hasOptions = field.type === "SELECT" || field.type === "RADIO" || field.type === "CHECKBOX";
  const maxLength =
    typeof field.validationConfig?.maxLength === "number" ? field.validationConfig.maxLength : "";

  return (
    <Box className={styles.formStack}>
      <LabelInput label="Clave (estable)" value={field.key} onChange={(v) => onChange({ ...field, key: v })} />
      <LabelInput label="Etiqueta" value={field.label} onChange={(v) => onChange({ ...field, label: v })} />
      <LabelInput
        label="Placeholder"
        value={field.placeholder ?? ""}
        onChange={(v) => onChange({ ...field, placeholder: v || null })}
      />
      <LabelTextarea
        label="Descripción"
        value={field.description ?? ""}
        onChange={(v) => onChange({ ...field, description: v || null })}
      />
      <label>
        Tipo
        <select
          className={styles.input}
          value={field.type}
          onChange={(e) => onChange({ ...field, type: e.target.value as FieldType })}
        >
          {FIELD_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.checkRow}>
        <input
          type="checkbox"
          checked={field.required}
          onChange={(e) => onChange({ ...field, required: e.target.checked })}
        />
        Obligatorio
      </label>
      <label className={styles.checkRow}>
        <input
          type="checkbox"
          checked={field.enabled}
          onChange={(e) => onChange({ ...field, enabled: e.target.checked })}
        />
        Activo en borrador
      </label>
      {(field.type === "TEXT" || field.type === "TEXTAREA") && (
        <LabelInput
          label="Máximo de caracteres"
          value={String(maxLength)}
          onChange={(v) =>
            onChange({
              ...field,
              validationConfig: { ...field.validationConfig, maxLength: Number(v) || undefined },
            })
          }
        />
      )}
      {hasOptions ? (
        <OptionsEditor
          options={field.options}
          onChange={(options) => onChange({ ...field, options })}
        />
      ) : null}
      <Box className={styles.actionsRow}>
        <button type="button" className={styles.button} onClick={onSave}>
          Guardar campo en borrador
        </button>
        <button type="button" className={`${styles.button} ${styles.buttonDanger}`} onClick={onDelete}>
          Eliminar campo
        </button>
      </Box>
    </Box>
  );
}

function OptionsEditor({
  options,
  onChange,
}: {
  options: FieldOption[];
  onChange: (options: FieldOption[]) => void;
}) {
  return (
    <Box className={styles.formStack}>
      <h3 className={styles.subheading}>Opciones</h3>
      {options.map((opt, index) => (
        <Box key={`${opt.value}-${index}`} className={styles.optionRow}>
          <input
            className={styles.input}
            value={opt.label}
            onChange={(e) => {
              const next = [...options];
              next[index] = { ...opt, label: e.target.value };
              onChange(next);
            }}
            placeholder="Etiqueta"
          />
          <input
            className={styles.input}
            value={opt.value}
            onChange={(e) => {
              const next = [...options];
              next[index] = { ...opt, value: e.target.value };
              onChange(next);
            }}
            placeholder="Valor"
          />
          <label className={styles.checkRow}>
            <input
              type="checkbox"
              checked={opt.enabled}
              onChange={(e) => {
                const next = [...options];
                next[index] = { ...opt, enabled: e.target.checked };
                onChange(next);
              }}
            />
            Activa
          </label>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonSecondary}`}
            onClick={() => onChange(options.filter((_, i) => i !== index))}
          >
            Quitar
          </button>
        </Box>
      ))}
      <button
        type="button"
        className={`${styles.button} ${styles.buttonSecondary}`}
        onClick={() =>
          onChange([
            ...options,
            { label: "Nueva opción", value: `opt_${Date.now()}`, position: options.length, enabled: true },
          ])
        }
      >
        + Agregar opción
      </button>
    </Box>
  );
}

function LabelInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <input className={styles.input} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function LabelTextarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <textarea className={styles.input} rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Box({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={className}>{children}</div>;
}