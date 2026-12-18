"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { revalidatePublishedFormCache } from "@/app/actions/revalidate-published-form";
import { formSplitVisual as staticSplitDefaults } from "@/config/formSplitVisual";
import {
  adminDiscardFormMedia,
  adminFetch,
  adminUploadFormMedia,
  fetchApiHealth,
} from "@/lib/api/admin-client";
import type { FormSplitVisualConfig, FormSplitVisualMode } from "@/lib/form/split-visual";
import { resolveFormMediaUrl } from "@/lib/form/split-visual";
import { AdminAlertDialog, type AdminAlertDialogProps } from "@/components/admin/AdminAlertDialog";
import { uniqueOptionValue } from "@/lib/form/option-value";
import styles from "@/app/admin/admin.module.css";

type FormBuilderTab = "general" | "fields";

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
  splitVisual: FormSplitVisualConfig;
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

type PendingMediaFiles = {
  video?: File;
  poster?: File;
  image?: File;
};

function defaultSplitVisual(): FormSplitVisualConfig {
  return {
    enabled: staticSplitDefaults.enabled,
    mode: "video",
    video: { ...staticSplitDefaults.video },
    poster: { ...staticSplitDefaults.poster },
  };
}

function normalizeDraft(raw: Omit<Draft, "splitVisual"> & { splitVisual?: FormSplitVisualConfig | null }): Draft {
  return {
    ...raw,
    splitVisual: raw.splitVisual ?? defaultSplitVisual(),
    fields: raw.fields.map((f) => ({
      ...f,
      options: [...f.options].sort((a, b) => a.position - b.position),
    })),
  };
}

function draftSignature(draft: Draft): string {
  return JSON.stringify(draft);
}

const emptyField = (position: number): DraftField => ({
  id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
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

function validateDraft(draft: Draft): string | null {
  for (const field of draft.fields) {
    const err = validateField(field);
    if (err) {
      return `«${field.label}»: ${err}`;
    }
  }
  if (draft.splitVisual.enabled && draft.splitVisual.mode === "video" && !draft.splitVisual.video?.src) {
    return "Configurá un video o cambiá el modo del panel lateral.";
  }
  if (draft.splitVisual.enabled && draft.splitVisual.mode === "image" && !draft.splitVisual.image?.src) {
    return "Configurá una imagen para el panel lateral.";
  }
  return null;
}

export function FormBuilder() {
  const [baseline, setBaseline] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertConfig | null>(null);
  const [alertBusy, setAlertBusy] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<PendingMediaFiles>({});
  const [mediaPreviewUrls, setMediaPreviewUrls] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<FormBuilderTab>("general");
  const loadSeq = useRef(0);

  const isDirty = useMemo(() => {
    if (!baseline || !draft) return false;
    const mediaPending = Boolean(pendingMedia.video || pendingMedia.poster || pendingMedia.image);
    return mediaPending || draftSignature(baseline) !== draftSignature(draft);
  }, [baseline, draft, pendingMedia]);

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

  const loadDraft = useCallback(async (): Promise<string | undefined> => {
    const seq = ++loadSeq.current;
    const data = await adminFetch<{ draft: Draft; bootstrap?: { source: string } }>(
      "/api/admin/form/draft",
    );
    if (seq !== loadSeq.current) {
      return undefined;
    }
    const normalized = normalizeDraft(data.draft);
    setBaseline(normalized);
    setDraft(normalized);
    setPendingMedia({});
    setMediaPreviewUrls({});
    setSelectedId((current) => {
      if (current && normalized.fields.some((f) => f.id === current)) {
        return current;
      }
      return normalized.fields[0]?.id ?? null;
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

  useEffect(() => {
  const urls: Record<string, string> = {};
    for (const [key, file] of Object.entries(pendingMedia)) {
      if (file) {
        urls[key] = URL.createObjectURL(file);
      }
    }
    setMediaPreviewUrls(urls);
    return () => {
      for (const url of Object.values(urls)) {
        URL.revokeObjectURL(url);
      }
    };
  }, [pendingMedia]);

  const fields = useMemo(
    () => (draft ? [...draft.fields].sort((a, b) => a.position - b.position) : []),
    [draft],
  );
  const selected = fields.find((f) => f.id === selectedId) ?? null;

  function updateDraft(next: Draft) {
    setDraft(next);
  }

  function reorderLocal(nextIds: string[]) {
    if (!draft) return;
    const map = new Map(draft.fields.map((f) => [f.id, f]));
    const reordered = nextIds
      .map((id, index) => {
        const field = map.get(id);
        return field ? { ...field, position: index } : null;
      })
      .filter((f): f is DraftField => f !== null);
    updateDraft({ ...draft, fields: reordered });
  }

  function createFieldLocal() {
    if (!draft) return;
    const field = emptyField(draft.fields.length);
    updateDraft({ ...draft, fields: [...draft.fields, field] });
    setSelectedId(field.id);
  }

  function removeFieldLocal(fieldId: string) {
    if (!draft) return;
    updateDraft({
      ...draft,
      fields: draft.fields.filter((f) => f.id !== fieldId),
    });
    if (selectedId === fieldId) {
      setSelectedId(null);
    }
  }

  async function uploadPendingSplitVisual(
    config: FormSplitVisualConfig,
  ): Promise<{ config: FormSplitVisualConfig; uploadedPaths: string[] }> {
    let next = { ...config };
    const uploadedPaths: string[] = [];
    try {
      if (pendingMedia.video) {
        const uploaded = await adminUploadFormMedia(pendingMedia.video);
        uploadedPaths.push(uploaded.publicPath);
        next = {
          ...next,
          mode: "video",
          video: { src: uploaded.publicPath, width: uploaded.width, height: uploaded.height },
        };
      }
      if (pendingMedia.poster) {
        const uploaded = await adminUploadFormMedia(pendingMedia.poster);
        uploadedPaths.push(uploaded.publicPath);
        next = {
          ...next,
          poster: {
            src: uploaded.publicPath,
            width: uploaded.width,
            height: uploaded.height,
            alt: next.poster?.alt ?? "",
          },
        };
      }
      if (pendingMedia.image) {
        const uploaded = await adminUploadFormMedia(pendingMedia.image);
        uploadedPaths.push(uploaded.publicPath);
        next = {
          ...next,
          mode: "image",
          image: {
            src: uploaded.publicPath,
            width: uploaded.width,
            height: uploaded.height,
            alt: next.image?.alt ?? "",
          },
        };
      }
      return { config: next, uploadedPaths };
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await adminDiscardFormMedia(uploadedPaths).catch(() => undefined);
      }
      throw err;
    }
  }

  function requestPublish() {
    if (!draft || !baseline) return;
    showAlert({
      title: "¿Publicar todos los cambios?",
      message:
        "Se guardará el borrador completo y el sitio público usará esta versión sin redeploy. Las solicitudes ya recibidas conservan su snapshot histórico.",
      variant: "default",
      confirmLabel: "Publicar cambios",
      cancelLabel: "Cancelar",
      showCancel: true,
      onConfirm: async () => {
        setBusy(true);
        let uploadedPaths: string[] = [];
        try {
          const uploadResult = await uploadPendingSplitVisual(draft.splitVisual);
          uploadedPaths = uploadResult.uploadedPaths;
          const splitVisual = uploadResult.config;
          const validationError = validateDraft({ ...draft, splitVisual });
          if (validationError) {
            throw new Error(validationError);
          }

          const deletedFieldIds = baseline.fields
            .map((f) => f.id)
            .filter((id) => !id.startsWith("temp_") && !draft.fields.some((f) => f.id === id));

          const payload = {
            title: draft.title,
            description: draft.description,
            submitButtonText: draft.submitButtonText,
            successMessage: draft.successMessage,
            errorMessage: draft.errorMessage,
            consentLabel: draft.consentLabel,
            consentRequired: draft.consentRequired,
            consentHelperText: draft.consentHelperText,
            requiredFieldsHint: draft.requiredFieldsHint,
            splitVisual,
            deletedFieldIds,
            fields: fields.map((field, index) => ({
              id: field.id.startsWith("temp_") ? undefined : field.id,
              key: field.key,
              label: field.label,
              placeholder: field.placeholder,
              description: field.description,
              type: field.type,
              required: field.required,
              enabled: field.enabled,
              position: index,
              validationConfig: field.validationConfig ?? {},
              options: field.options.map((opt, optIndex) => ({
                label: opt.label,
                value: opt.value,
                position: optIndex,
                enabled: opt.enabled,
              })),
            })),
          };

          await adminFetch("/api/admin/form/publish", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          await revalidatePublishedFormCache();
          setPendingMedia({});
          await loadDraft();
          setAlert(null);
          showSuccess(
            "Cambios publicados",
            "La nueva versión del formulario y del panel visual está disponible en el sitio.",
          );
        } catch (err) {
          if (uploadedPaths.length > 0) {
            await adminDiscardFormMedia(uploadedPaths).catch(() => undefined);
          }
          setAlert(null);
          showError(err instanceof Error ? err.message : "Error de API");
          throw err;
        } finally {
          setBusy(false);
        }
      },
    });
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
        <div>
          <h1 id="admin-form-title" className={styles.pageTitle}>
            Formulario
          </h1>
          <p className={styles.pageSubtitle}>
            Editá campos y configuración; los cambios se aplican al sitio solo al publicar.
          </p>
        </div>
        <div className={styles.actionsRow}>
          {isDirty ? (
            <span className={styles.pendingBadge} role="status">
              Cambios pendientes
            </span>
          ) : null}
          <button
            type="button"
            className={styles.button}
            disabled={busy || !isDirty}
            onClick={requestPublish}
          >
            Publicar cambios
          </button>
        </div>
      </header>

      <div className={styles.formBuilderTabs} role="tablist" aria-label="Secciones del formulario">
        <button
          type="button"
          role="tab"
          id="form-tab-general"
          aria-selected={activeTab === "general"}
          aria-controls="form-panel-general"
          className={`${styles.formBuilderTab} ${activeTab === "general" ? styles.formBuilderTabActive : ""}`}
          disabled={busy}
          onClick={() => setActiveTab("general")}
        >
          Configuración general
        </button>
        <button
          type="button"
          role="tab"
          id="form-tab-fields"
          aria-selected={activeTab === "fields"}
          aria-controls="form-panel-fields"
          className={`${styles.formBuilderTab} ${activeTab === "fields" ? styles.formBuilderTabActive : ""}`}
          disabled={busy}
          onClick={() => setActiveTab("fields")}
        >
          Campos
        </button>
      </div>

      {activeTab === "general" ? (
        <div
          className={`${styles.panelCard} ${styles.formTabPanel}`}
          id="form-panel-general"
          role="tabpanel"
          aria-labelledby="form-tab-general"
        >
          <h2>Configuración general</h2>
          <Box className={styles.formGeneralGrid}>
            <LabelInput
              label="Título"
              value={draft.title}
              disabled={busy}
              onChange={(v) => updateDraft({ ...draft, title: v })}
            />
            <LabelInput
              label="Texto del botón"
              value={draft.submitButtonText}
              disabled={busy}
              onChange={(v) => updateDraft({ ...draft, submitButtonText: v })}
            />
            <Box className={`${styles.formGeneralGridWide} ${styles.fieldEditorFull}`}>
              <LabelTextarea
                label="Descripción"
                value={draft.description}
                disabled={busy}
                onChange={(v) => updateDraft({ ...draft, description: v })}
              />
            </Box>
            <LabelInput
              label="Mensaje de éxito"
              value={draft.successMessage}
              disabled={busy}
              onChange={(v) => updateDraft({ ...draft, successMessage: v })}
            />
            <LabelInput
              label="Mensaje de error"
              value={draft.errorMessage}
              disabled={busy}
              onChange={(v) => updateDraft({ ...draft, errorMessage: v })}
            />
            <Box className={styles.formGeneralGridWide}>
              <LabelInput
                label="Texto de consentimiento"
                value={draft.consentLabel ?? ""}
                disabled={busy}
                onChange={(v) => updateDraft({ ...draft, consentLabel: v || null })}
              />
            </Box>
            <label className={styles.checkRow}>
              <input
                type="checkbox"
                disabled={busy}
                checked={draft.consentRequired}
                onChange={(e) => updateDraft({ ...draft, consentRequired: e.target.checked })}
              />
              Consentimiento obligatorio
            </label>
            <LabelInput
              label="Hint de obligatorios"
              value={draft.requiredFieldsHint}
              disabled={busy}
              onChange={(v) => updateDraft({ ...draft, requiredFieldsHint: v })}
            />
            <Box className={styles.formGeneralGridWide}>
              <LabelTextarea
                label="Ayuda de privacidad"
                value={draft.consentHelperText ?? ""}
                disabled={busy}
                onChange={(v) => updateDraft({ ...draft, consentHelperText: v || null })}
              />
            </Box>
          </Box>

          <SplitVisualEditor
            disabled={busy}
            config={draft.splitVisual}
            pending={pendingMedia}
            previewUrls={mediaPreviewUrls}
            onConfigChange={(splitVisual) => updateDraft({ ...draft, splitVisual })}
            onPendingChange={setPendingMedia}
          />
        </div>
      ) : (
        <div
          className={styles.formFieldsLayout}
          id="form-panel-fields"
          role="tabpanel"
          aria-labelledby="form-tab-fields"
        >
          <Box className={styles.panelCard}>
            <Box className={styles.rowBetween}>
              <h2>Campos</h2>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonSecondary}`}
                disabled={busy}
                onClick={createFieldLocal}
              >
                + Agregar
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
                    reorderLocal(ids);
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
                      {fieldNeedsOptions(field.type) ? (
                        <span className={styles.label}> · {field.options.length} opciones</span>
                      ) : null}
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
                onChange={(next) => {
                  updateDraft({
                    ...draft,
                    fields: draft.fields.map((f) => (f.id === next.id ? next : f)),
                  });
                }}
                onRemove={() => removeFieldLocal(selected.id)}
              />
            )}
          </Box>
        </div>
      )}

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

function SplitVisualEditor({
  config,
  disabled,
  pending,
  previewUrls,
  onConfigChange,
  onPendingChange,
}: {
  config: FormSplitVisualConfig;
  disabled: boolean;
  pending: PendingMediaFiles;
  previewUrls: Record<string, string>;
  onConfigChange: (config: FormSplitVisualConfig) => void;
  onPendingChange: (next: PendingMediaFiles) => void;
}) {
  const previewVideo =
    previewUrls.video ??
    (config.video?.src ? resolveFormMediaUrl(config.video.src) : undefined);
  const previewPoster =
    previewUrls.poster ??
    (config.poster?.src ? resolveFormMediaUrl(config.poster.src) : undefined);
  const previewImage =
    previewUrls.image ?? (config.image?.src ? resolveFormMediaUrl(config.image.src) : undefined);

  function setMode(mode: FormSplitVisualMode) {
    onConfigChange({ ...config, enabled: mode !== "none", mode });
  }

  return (
    <Box className={`${styles.formStack} ${styles.splitVisualBlock} ${styles.formGeneralGridWide}`}>
      <h3 className={styles.subheading}>Panel lateral (imagen o video)</h3>
      <label className={styles.checkRow}>
        <input
          type="checkbox"
          disabled={disabled}
          checked={config.enabled && config.mode !== "none"}
          onChange={(e) => setMode(e.target.checked ? "video" : "none")}
        />
        Mostrar panel multimedia junto al formulario
      </label>
      {config.enabled && config.mode !== "none" ? (
        <>
          <label>
            Tipo de contenido
            <select
              className={styles.input}
              disabled={disabled}
              value={config.mode}
              onChange={(e) => setMode(e.target.value as FormSplitVisualMode)}
            >
              <option value="video">Video con póster</option>
              <option value="image">Imagen estática</option>
            </select>
          </label>

          {config.mode === "video" ? (
            <>
              <label>
                Video (MP4 / WebM, máx. 40 MB)
                <input
                  type="file"
                  className={styles.input}
                  accept="video/mp4,video/webm"
                  disabled={disabled}
                  onChange={(e) =>
                    onPendingChange({ ...pending, video: e.target.files?.[0] ?? undefined })
                  }
                />
              </label>
              <label>
                Póster (WebP / JPEG / PNG, máx. 5 MB)
                <input
                  type="file"
                  className={styles.input}
                  accept="image/webp,image/jpeg,image/png"
                  disabled={disabled}
                  onChange={(e) =>
                    onPendingChange({ ...pending, poster: e.target.files?.[0] ?? undefined })
                  }
                />
              </label>
              {previewVideo ? (
                <video className={styles.splitVisualPreview} src={previewVideo} poster={previewPoster} controls muted />
              ) : null}
            </>
          ) : (
            <>
              <label>
                Imagen (WebP / JPEG / PNG, máx. 5 MB)
                <input
                  type="file"
                  className={styles.input}
                  accept="image/webp,image/jpeg,image/png"
                  disabled={disabled}
                  onChange={(e) =>
                    onPendingChange({ ...pending, image: e.target.files?.[0] ?? undefined })
                  }
                />
              </label>
              <LabelInput
                label="Texto alternativo"
                value={config.image?.alt ?? ""}
                disabled={disabled}
                onChange={(alt) =>
                  onConfigChange({
                    ...config,
                    image: {
                      src: config.image?.src ?? "",
                      width: config.image?.width ?? 800,
                      height: config.image?.height ?? 1120,
                      alt,
                    },
                  })
                }
              />
              {previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.splitVisualPreview} src={previewImage} alt={config.image?.alt ?? ""} />
              ) : null}
            </>
          )}

          <button
            type="button"
            className={`${styles.button} ${styles.buttonSecondary}`}
            disabled={disabled}
            onClick={() => {
              onPendingChange({});
              onConfigChange({
                enabled: config.enabled,
                mode: config.mode,
                video: undefined,
                poster: undefined,
                image: undefined,
              });
            }}
          >
            Quitar multimedia
          </button>
        </>
      ) : null}
    </Box>
  );
}

function FieldEditor({
  field,
  disabled,
  onChange,
  onRemove,
}: {
  field: DraftField;
  disabled: boolean;
  onChange: (field: DraftField) => void;
  onRemove: () => void;
}) {
  const hasOptions = fieldNeedsOptions(field.type);
  const maxLength =
    typeof field.validationConfig?.maxLength === "number" ? field.validationConfig.maxLength : "";

  return (
    <Box className={styles.fieldEditorGrid}>
      <LabelInput
        label="Clave (estable)"
        value={field.key}
        disabled={disabled}
        onChange={(v) => onChange({ ...field, key: v })}
      />
      <LabelInput
        label="Etiqueta"
        value={field.label}
        disabled={disabled}
        onChange={(v) => onChange({ ...field, label: v })}
      />
      <LabelInput
        label="Placeholder"
        value={field.placeholder ?? ""}
        disabled={disabled}
        onChange={(v) => onChange({ ...field, placeholder: v || null })}
      />
      <label>
        Tipo
        <select
          className={styles.input}
          value={field.type}
          disabled={disabled}
          onChange={(e) => onChange({ ...field, type: e.target.value as FieldType })}
        >
          {FIELD_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </label>
      <label className={`${styles.checkRow} ${styles.fieldEditorFull}`}>
        <input
          type="checkbox"
          disabled={disabled}
          checked={field.required}
          onChange={(e) => onChange({ ...field, required: e.target.checked })}
        />
        Obligatorio
      </label>
      <label className={styles.checkRow}>
        <input
          type="checkbox"
          disabled={disabled}
          checked={field.enabled}
          onChange={(e) => onChange({ ...field, enabled: e.target.checked })}
        />
        Activo en formulario
      </label>
      <Box className={styles.fieldEditorFull}>
        <LabelTextarea
          label="Descripción"
          value={field.description ?? ""}
          disabled={disabled}
          onChange={(v) => onChange({ ...field, description: v || null })}
        />
      </Box>
      {(field.type === "TEXT" || field.type === "TEXTAREA") && (
        <LabelInput
          label="Máximo de caracteres"
          value={String(maxLength)}
          disabled={disabled}
          onChange={(v) =>
            onChange({
              ...field,
              validationConfig: { ...field.validationConfig, maxLength: Number(v) || undefined },
            })
          }
        />
      )}
      {hasOptions ? (
        <Box className={styles.fieldEditorFull}>
          <OptionsEditor
            fieldType={field.type}
            disabled={disabled}
            options={field.options}
            onChange={(options) => onChange({ ...field, options })}
          />
        </Box>
      ) : null}
      <Box className={`${styles.actionsRow} ${styles.fieldEditorFull}`}>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonDanger}`}
          disabled={disabled}
          onClick={onRemove}
        >
          Quitar campo (pendiente de publicar)
        </button>
      </Box>
    </Box>
  );
}

function optionsHideInternalValue(fieldType: FieldType) {
  return fieldType === "SELECT" || fieldType === "RADIO" || fieldType === "CHECKBOX";
}

function OptionsEditor({
  fieldType,
  options,
  disabled,
  onChange,
}: {
  fieldType: FieldType;
  options: FieldOption[];
  disabled: boolean;
  onChange: (options: FieldOption[]) => void;
}) {
  const hideValue = optionsHideInternalValue(fieldType);
  const move = (index: number, delta: number) => {
    const next = [...options];
    const to = index + delta;
    if (to < 0 || to >= next.length) return;
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(to, 0, item);
    onChange(next.map((opt, i) => ({ ...opt, position: i })));
  };

  return (
    <Box className={styles.formStack}>
      <h3 className={styles.subheading}>Opciones</h3>
      {options.length === 0 ? (
        <p className={styles.label}>Sin opciones. Agregá al menos una para publicar.</p>
      ) : null}
      {options.map((opt, index) => (
        <Box
          key={`${opt.value}-${index}`}
          className={hideValue ? styles.optionRowCompact : styles.optionRow}
        >
          <input
            className={styles.input}
            value={opt.label}
            disabled={disabled}
            aria-label="Etiqueta de la opción"
            onChange={(e) => {
              const next = [...options];
              next[index] = { ...opt, label: e.target.value };
              onChange(next);
            }}
            placeholder="Etiqueta"
          />
          {!hideValue ? (
            <input
              className={styles.input}
              value={opt.value}
              disabled={disabled}
              onChange={(e) => {
                const next = [...options];
                next[index] = { ...opt, value: e.target.value };
                onChange(next);
              }}
              placeholder="Valor guardado"
            />
          ) : null}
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
          <div className={styles.optionOrderBtns}>
            <button
              type="button"
              className={`${styles.button} ${styles.buttonSecondary}`}
              disabled={disabled || index === 0}
              onClick={() => move(index, -1)}
              aria-label="Subir opción"
            >
              ↑
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.buttonSecondary}`}
              disabled={disabled || index === options.length - 1}
              onClick={() => move(index, 1)}
              aria-label="Bajar opción"
            >
              ↓
            </button>
          </div>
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
        onClick={() => {
          const defaultLabel = "Nueva opción";
          const existing = options.map((o) => o.value);
          const value = hideValue
            ? uniqueOptionValue(defaultLabel, existing)
            : `opt_${Date.now()}`;
          onChange([
            ...options,
            { label: defaultLabel, value, position: options.length, enabled: true },
          ]);
        }}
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