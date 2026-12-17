"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { revalidatePublishedFormCache } from "@/app/actions/revalidate-published-form";
import { adminFetch, fetchApiHealth } from "@/lib/api/admin-client";
import { AdminAlertDialog, type AdminAlertDialogProps } from "@/components/admin/AdminAlertDialog";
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

type AlertConfig = {
  title: string;
  message: string;
  variant?: AdminAlertDialogProps["variant"];
  confirmLabel?: string;
  cancelLabel?: string;
  showCancel?: boolean;
  onConfirm: () => void | Promise<void>;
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

function fieldNeedsOptions(type: FieldType) {
  return type === "SELECT" || type === "RADIO" || type === "CHECKBOX";
}

function validateField(field: DraftField): string | null {
  if (!field.label.trim()) {
    return "La etiqueta del campo no puede estar vacía.";
  }
  if (!field.key.trim()) {
    return "La clave del campo no puede estar vacía.";
  }
  if (fieldNeedsOptions(field.type)) {
    if (field.options.length === 0) {
      return "Agregá al menos una opción para este tipo de campo.";
    }
    for (const opt of field.options) {
      if (!opt.label.trim() || !opt.value.trim()) {
        return "Cada opción debe tener etiqueta y valor.";
      }
    }
  }
  return null;
}

export function FormBuilder() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertConfig | null>(null);
  const [alertBusy, setAlertBusy] = useState(false);
  const loadSeq = useRef(0);

  const showAlert = useCallback((config: AlertConfig) => {
    setAlert(config);
  }, []);

  const closeAlert = useCallback(() => {
    if (!alertBusy) {
      setAlert(null);
    }
  }, [alertBusy]);

  const showError = useCallback(
    (message: string, title = "No se pudo completar la operación") => {
      showAlert({
        title,
        message,
        variant: "error",
        confirmLabel: "Aceptar",
        onConfirm: () => setAlert(null),
      });
    },
    [showAlert],
  );

  const showSuccess = useCallback(
    (title: string, message: string) => {
      showAlert({
        title,
        message,
        variant: "success",
        confirmLabel: "Aceptar",
        onConfirm: () => setAlert(null),
      });
    },
    [showAlert],
  );

  const runMutation = useCallback(
    async (fn: () => Promise<void>, success: { title: string; message: string }) => {
      setBusy(true);
      try {
        await fn();
        showSuccess(success.title, success.message);
      } catch (err) {
        showError(err instanceof Error ? err.message : "Error de API");
      } finally {
        setBusy(false);
      }
    },
    [showError, showSuccess],
  );

  const loadDraft = useCallback(async (): Promise<string | undefined> => {
    const seq = ++loadSeq.current;
    const data = await adminFetch<{ draft: Draft; bootstrap?: { source: string } }>(
      "/api/admin/form/draft",
    );
    if (seq !== loadSeq.current) {
      return undefined;
    }
    setDraft(data.draft);
    setSelectedId((current) => {
      if (current && data.draft.fields.some((f) => f.id === current)) {
        return current;
      }
      return data.draft.fields[0]?.id ?? null;
    });
    return data.bootstrap?.source;
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const bootstrap = await loadDraft();
        if (bootstrap === "from_publication") {
          showSuccess(
            "Borrador restaurado",
            "Se recuperó el borrador desde la última versión publicada. La versión publicada no cambió.",
          );
        } else if (bootstrap === "default") {
          showSuccess(
            "Borrador inicial",
            "Se creó un borrador inicial. Revisá la configuración antes de publicar.",
          );
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Error";
        const health = await fetchApiHealth();
        if (health && health.build?.formDraftBootstrap !== true) {
          setLoadError(
            `${message} La API en ejecución no reporta formDraftBootstrap en /health; reconstruí EasyPanel desde main.`,
          );
          return;
        }
        if (health?.build?.commit) {
          setLoadError(`${message} (API build commit: ${health.build.commit})`);
          return;
        }
        setLoadError(message);
      }
    })();
  }, [loadDraft, showSuccess]);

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
    }, { title: "Borrador guardado", message: "La configuración general del borrador se guardó correctamente." });
  }

  async function saveField(field: DraftField) {
    const validationError = validateField(field);
    if (validationError) {
      showError(validationError, "Revisá el campo");
      return;
    }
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
    }, {
      title: "Campo guardado",
      message: `El campo «${field.label}» se guardó en el borrador.`,
    });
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
    }, { title: "Campo creado", message: "El nuevo campo se agregó al borrador." });
  }

  function requestDeleteField(field: DraftField) {
    showAlert({
      title: "¿Eliminar este campo?",
      message: `Se eliminará el campo «${field.label}» del borrador del formulario. Esta acción no debe modificar las solicitudes históricas existentes.`,
      variant: "destructive",
      confirmLabel: "Eliminar campo",
      cancelLabel: "Cancelar",
      showCancel: true,
      onConfirm: async () => {
        setBusy(true);
        try {
          await adminFetch(`/api/admin/form/fields/${field.id}`, { method: "DELETE" });
          if (selectedId === field.id) {
            setSelectedId(null);
          }
          await loadDraft();
          setAlert(null);
          showSuccess("Campo eliminado", `«${field.label}» se eliminó del borrador.`);
        } catch (err) {
          setAlert(null);
          showError(err instanceof Error ? err.message : "Error de API");
          throw err;
        } finally {
          setBusy(false);
        }
      },
    });
  }

  function requestPublish() {
    showAlert({
      title: "¿Publicar una nueva versión?",
      message:
        "El sitio público usará esta configuración del borrador sin redeploy. Las solicitudes ya recibidas conservan su snapshot histórico.",
      variant: "default",
      confirmLabel: "Publicar",
      cancelLabel: "Cancelar",
      showCancel: true,
      onConfirm: async () => {
        setBusy(true);
        try {
          await adminFetch("/api/admin/form/publish", { method: "POST" });
          await revalidatePublishedFormCache();
          setAlert(null);
          showSuccess("Versión publicada", "La nueva versión del formulario está disponible en el sitio.");
        } catch (err) {
          setAlert(null);
          showError(err instanceof Error ? err.message : "Error de API");
          throw err;
        } finally {
          setBusy(false);
        }
      },
    });
  }

  async function reorder(nextIds: string[]) {
    setBusy(true);
    try {
      await adminFetch("/api/admin/form/fields/reorder", {
        method: "PUT",
        body: JSON.stringify({ orderedFieldIds: nextIds }),
      });
      await loadDraft();
    } catch (err) {
      showError(err instanceof Error ? err.message : "No se pudo reordenar.");
      await loadDraft();
    } finally {
      setBusy(false);
    }
  }

  if (!draft) {
    if (loadError) {
      return (
        <AdminAlertDialog
          open
          title="No se pudo cargar el formulario"
          message={loadError}
          variant="error"
          confirmLabel="Aceptar"
          onConfirm={() => setLoadError("")}
          onCancel={() => setLoadError("")}
        />
      );
    }
    return <p className={styles.loadingBlock}>Cargando formulario…</p>;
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
            <LabelInput
              label="Título"
              value={draft.title}
              disabled={busy}
              onChange={(v) => setDraft({ ...draft, title: v })}
            />
            <LabelTextarea
              label="Descripción"
              value={draft.description}
              disabled={busy}
              onChange={(v) => setDraft({ ...draft, description: v })}
            />
            <LabelInput
              label="Texto del botón"
              value={draft.submitButtonText}
              disabled={busy}
              onChange={(v) => setDraft({ ...draft, submitButtonText: v })}
            />
            <LabelInput
              label="Mensaje de éxito"
              value={draft.successMessage}
              disabled={busy}
              onChange={(v) => setDraft({ ...draft, successMessage: v })}
            />
            <LabelInput
              label="Mensaje de error"
              value={draft.errorMessage}
              disabled={busy}
              onChange={(v) => setDraft({ ...draft, errorMessage: v })}
            />
            <LabelInput
              label="Texto de consentimiento"
              value={draft.consentLabel ?? ""}
              disabled={busy}
              onChange={(v) => setDraft({ ...draft, consentLabel: v || null })}
            />
            <label className={styles.checkRow}>
              <input
                type="checkbox"
                disabled={busy}
                checked={draft.consentRequired}
                onChange={(e) => setDraft({ ...draft, consentRequired: e.target.checked })}
              />
              Consentimiento obligatorio
            </label>
            <LabelTextarea
              label="Ayuda de privacidad"
              value={draft.consentHelperText ?? ""}
              disabled={busy}
              onChange={(v) => setDraft({ ...draft, consentHelperText: v || null })}
            />
            <LabelInput
              label="Hint de obligatorios"
              value={draft.requiredFieldsHint}
              disabled={busy}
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
            <button type="button" className={styles.button} disabled={busy} onClick={requestPublish}>
              Publicar cambios
            </button>
          </Box>
        </Box>

        <Box className={styles.panelCard}>
          <Box className={styles.rowBetween}>
            <h2>Campos</h2>
            <button
              type="button"
              className={`${styles.button} ${styles.buttonSecondary}`}
              disabled={busy}
              onClick={() => void createField()}
            >
              + Crear campo
            </button>
          </Box>
          <ul className={styles.fieldList}>
            {fields.map((field) => (
              <li
                key={field.id}
                className={`${styles.fieldItem} ${selectedId === field.id ? styles.fieldItemActive : ""} ${!field.enabled ? styles.fieldItemDisabled : ""}`}
                draggable={!busy}
                onDragStart={() => setDraggingId(field.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (busy || !draggingId || draggingId === field.id) return;
                  const ids = fields.map((f) => f.id);
                  const from = ids.indexOf(draggingId);
                  const to = ids.indexOf(field.id);
                  ids.splice(from, 1);
                  ids.splice(to, 0, draggingId);
                  void reorder(ids);
                  setDraggingId(null);
                }}
              >
                <button
                  type="button"
                  className={styles.fieldPick}
                  disabled={busy}
                  onClick={() => setSelectedId(field.id)}
                >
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
              key={selected.id}
              field={selected}
              disabled={busy}
              onPreviewChange={(next) => {
                setDraft({
                  ...draft,
                  fields: draft.fields.map((f) => (f.id === next.id ? next : f)),
                });
              }}
              onSave={(fieldToSave) => void saveField(fieldToSave)}
              onDelete={() => requestDeleteField(selected)}
            />
          )}
        </Box>
      </Box>

      {busy ? (
        <p className={styles.loadingBlock} aria-live="polite">
          Procesando…
        </p>
      ) : null}

      {alert ? (
        <AdminAlertDialog
          open
          title={alert.title}
          message={alert.message}
          variant={alert.variant}
          confirmLabel={alert.confirmLabel}
          cancelLabel={alert.cancelLabel}
          showCancel={alert.showCancel}
          busy={alertBusy}
          onCancel={closeAlert}
          onConfirm={async () => {
            if (alert.showCancel) {
              setAlertBusy(true);
            }
            try {
              await alert.onConfirm();
              if (!alert.showCancel) {
                setAlert(null);
              }
            } catch (err) {
              showError(err instanceof Error ? err.message : "Error de API");
            } finally {
              if (alert.showCancel) {
                setAlertBusy(false);
              }
            }
          }}
        />
      ) : null}
    </section>
  );
}

function FieldEditor({
  field,
  disabled,
  onPreviewChange,
  onSave,
  onDelete,
}: {
  field: DraftField;
  disabled: boolean;
  onPreviewChange: (field: DraftField) => void;
  onSave: (field: DraftField) => void;
  onDelete: () => void;
}) {
  const [local, setLocal] = useState<DraftField>(field);

  useEffect(() => {
    setLocal(field);
  }, [field]);

  const update = (next: DraftField) => {
    setLocal(next);
    onPreviewChange(next);
  };

  const hasOptions = fieldNeedsOptions(local.type);
  const maxLength =
    typeof local.validationConfig?.maxLength === "number" ? local.validationConfig.maxLength : "";

  return (
    <Box className={styles.formStack}>
      <LabelInput
        label="Clave (estable)"
        value={local.key}
        disabled={disabled}
        onChange={(v) => update({ ...local, key: v })}
      />
      <LabelInput
        label="Etiqueta"
        value={local.label}
        disabled={disabled}
        onChange={(v) => update({ ...local, label: v })}
      />
      <LabelInput
        label="Placeholder"
        value={local.placeholder ?? ""}
        disabled={disabled}
        onChange={(v) => update({ ...local, placeholder: v || null })}
      />
      <LabelTextarea
        label="Descripción"
        value={local.description ?? ""}
        disabled={disabled}
        onChange={(v) => update({ ...local, description: v || null })}
      />
      <label>
        Tipo
        <select
          className={styles.input}
          value={local.type}
          disabled={disabled}
          onChange={(e) => update({ ...local, type: e.target.value as FieldType })}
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
          disabled={disabled}
          checked={local.required}
          onChange={(e) => update({ ...local, required: e.target.checked })}
        />
        Obligatorio
      </label>
      <label className={styles.checkRow}>
        <input
          type="checkbox"
          disabled={disabled}
          checked={local.enabled}
          onChange={(e) => update({ ...local, enabled: e.target.checked })}
        />
        Activo en borrador
      </label>
      {(local.type === "TEXT" || local.type === "TEXTAREA") && (
        <LabelInput
          label="Máximo de caracteres"
          value={String(maxLength)}
          disabled={disabled}
          onChange={(v) =>
            update({
              ...local,
              validationConfig: { ...local.validationConfig, maxLength: Number(v) || undefined },
            })
          }
        />
      )}
      {hasOptions ? (
        <OptionsEditor
          disabled={disabled}
          options={local.options}
          onChange={(options) => update({ ...local, options })}
        />
      ) : null}
      <Box className={styles.actionsRow}>
        <button type="button" className={styles.button} disabled={disabled} onClick={() => onSave(local)}>
          Guardar campo en borrador
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonDanger}`}
          disabled={disabled}
          onClick={onDelete}
        >
          Eliminar campo
        </button>
      </Box>
    </Box>
  );
}

function OptionsEditor({
  options,
  disabled,
  onChange,
}: {
  options: FieldOption[];
  disabled: boolean;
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
            disabled={disabled}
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
            disabled={disabled}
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
              disabled={disabled}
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
            disabled={disabled}
            onClick={() => onChange(options.filter((_, i) => i !== index))}
          >
            Quitar
          </button>
        </Box>
      ))}
      <button
        type="button"
        className={`${styles.button} ${styles.buttonSecondary}`}
        disabled={disabled}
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
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <input
        className={styles.input}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function LabelTextarea({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <textarea
        className={styles.input}
        rows={3}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function Box({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={className}>{children}</div>;
}