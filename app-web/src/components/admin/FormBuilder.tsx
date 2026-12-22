"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { revalidatePublishedFormCache } from "@/app/actions/revalidate-published-form";
import { formSplitVisual as staticSplitDefaults } from "@/config/formSplitVisual";
import {
  adminDiscardFormMedia,
  adminFetch,
  adminUploadFormMedia,
  fetchApiHealth,
} from "@/lib/api/admin-client";
import type { FormSplitVisualConfig } from "@/lib/form/split-visual";
import {
  applyUploadedFormMedia,
  compactSplitVisual,
  reconcileSplitVisualForSave,
} from "@/lib/form/split-visual";
import type { FormMediaSlot } from "@/lib/form/validate-form-media-file";
import { SplitVisualMediaPanel } from "@/components/admin/SplitVisualMediaPanel";
import type { PendingMediaFiles } from "@/components/admin/form-builder-types";
import { AdminAlertDialog, type AdminAlertDialogProps } from "@/components/admin/AdminAlertDialog";
import { uniqueOptionValue } from "@/lib/form/option-value";
import { FIELD_TYPES_ORDERED, fieldTypeLabel, type LabeledFieldType } from "@/lib/form/field-type-labels";
import f from "@/components/admin/FormBuilder.module.css";

type FormBuilderTab = "general" | "fields";

type FieldType = LabeledFieldType;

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

function defaultSplitVisual(): FormSplitVisualConfig {
  return {
    enabled: staticSplitDefaults.enabled,
    mode: "video",
    video: { ...staticSplitDefaults.video },
  };
}

function normalizeDraft(raw: Omit<Draft, "splitVisual"> & { splitVisual?: FormSplitVisualConfig | null }): Draft {
  return {
    ...raw,
    splitVisual: raw.splitVisual ?? defaultSplitVisual(),
    fields: (raw.fields ?? []).map((f) => ({
      ...f,
      options: [...f.options].sort((a, b) => a.position - b.position),
    })),
  };
}

function splitVisualFromApiDraft(raw: { splitVisual?: FormSplitVisualConfig | null }): FormSplitVisualConfig {
  if (raw.splitVisual && typeof raw.splitVisual === "object") {
    return raw.splitVisual;
  }
  return defaultSplitVisual();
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

function buildDraftSyncPayload(
  draft: Draft,
  baseline: Draft,
  fields: DraftField[],
  splitVisual: FormSplitVisualConfig,
) {
  const deletedFieldIds = baseline.fields
    .map((f) => f.id)
    .filter((id) => !id.startsWith("temp_") && !draft.fields.some((f) => f.id === id));

  return {
    title: draft.title,
    description: draft.description,
    submitButtonText: draft.submitButtonText,
    successMessage: draft.successMessage,
    errorMessage: draft.errorMessage,
    consentLabel: draft.consentLabel,
    consentRequired: draft.consentRequired,
    consentHelperText: draft.consentHelperText,
    requiredFieldsHint: draft.requiredFieldsHint,
    splitVisual: assertPersistableSplitVisual(compactSplitVisual(splitVisual)),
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
}

function assertPersistableSplitVisual(config: FormSplitVisualConfig): FormSplitVisualConfig {
  const paths = [config.image?.src, config.video?.src].filter(Boolean) as string[];
  for (const src of paths) {
    if (src.startsWith("blob:")) {
      throw new Error(
        "La imagen o el video aún no se subieron al servidor. Esperá a que termine la carga antes de guardar.",
      );
    }
  }
  return config;
}

function assertServerPersistedSplitVisual(
  expected: FormSplitVisualConfig,
  actual: FormSplitVisualConfig,
) {
  const want = compactSplitVisual(expected);
  const got = compactSplitVisual(actual);
  const paths = (config: FormSplitVisualConfig) =>
    [config.image?.src, config.video?.src].filter(Boolean) as string[];

  if (want.mode !== got.mode || want.enabled !== got.enabled) {
    throw new Error(
      "El servidor no confirmó la configuración multimedia guardada. La vista previa no cambió.",
    );
  }
  for (const path of paths(want)) {
    if (!paths(got).includes(path)) {
      throw new Error(
        "El servidor no devolvió la referencia multimedia guardada. La imagen o el video no quedaron guardados.",
      );
    }
  }
}

const MEDIA_PERSIST_FAILURE_MESSAGE =
  "No se pudo guardar la imagen o el video en el borrador. La vista previa anterior se restauró.";

function validateDraft(draft: Draft, pending: PendingMediaFiles): string | null {
  for (const field of draft.fields) {
    const err = validateField(field);
    if (err) {
      return `«${field.label}»: ${err}`;
    }
  }
  if (!draft.splitVisual.enabled) {
    return null;
  }
  if (draft.splitVisual.mode === "none") {
    return "Elegí si el panel lateral usará una imagen o un video.";
  }
  if (draft.splitVisual.mode === "video" && !draft.splitVisual.video?.src && !pending.video) {
    return "Subí un video para el panel lateral o elegí el modo imagen.";
  }
  if (draft.splitVisual.mode === "image" && !draft.splitVisual.image?.src && !pending.image) {
    return "Subí una imagen para el panel lateral o elegí el modo video.";
  }
  return null;
}

export function FormBuilder() {
  const [baseline, setBaseline] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [activeMediaUploadSlot, setActiveMediaUploadSlot] = useState<FormMediaSlot | null>(null);
  const mediaUploadInFlightRef = useRef(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertConfig | null>(null);
  const [alertBusy, setAlertBusy] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<PendingMediaFiles>({});
  const [activeTab, setActiveTab] = useState<FormBuilderTab>("general");
  const loadSeq = useRef(0);
  const draftRef = useRef<Draft | null>(null);
  const baselineRef = useRef<Draft | null>(null);
  draftRef.current = draft;
  baselineRef.current = baseline;

  const setMediaUploadBusy = useCallback((busy: boolean, slot?: FormMediaSlot | null) => {
    mediaUploadInFlightRef.current = Math.max(
      0,
      mediaUploadInFlightRef.current + (busy ? 1 : -1),
    );
    setMediaUploading(mediaUploadInFlightRef.current > 0);
    if (slot !== undefined) {
      setActiveMediaUploadSlot(busy ? slot : null);
    }
  }, []);

  const isDirty = useMemo(() => {
    if (!baseline || !draft) return false;
    const mediaPending = Boolean(pendingMedia.video || pendingMedia.image);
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

  const loadDraft = useCallback(async (): Promise<
    { bootstrap?: string; draft: Draft } | undefined
  > => {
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
    setSelectedId((current) => {
      if (current && normalized.fields.some((f) => f.id === current)) {
        return current;
      }
      return normalized.fields[0]?.id ?? null;
    });
    return { bootstrap: data.bootstrap?.source, draft: normalized };
  }, []);

  const persistSplitVisualDraftMeta = useCallback(async (splitVisual: FormSplitVisualConfig) => {
    const payload = assertPersistableSplitVisual(compactSplitVisual(splitVisual));
    const data = await adminFetch<{ draft: Draft }>("/api/admin/form/draft", {
      method: "PUT",
      body: JSON.stringify({ splitVisual: payload }),
    });
    assertServerPersistedSplitVisual(payload, splitVisualFromApiDraft(data.draft));
    return payload;
  }, []);

  const applyPersistedSplitVisual = useCallback(
    async (
      splitVisual: FormSplitVisualConfig,
      options?: { manageUploadState?: boolean; syncBaseline?: boolean },
    ) => {
      if (!draftRef.current) {
        throw new Error("El borrador aún no está listo.");
      }
      const manageUploadState = options?.manageUploadState !== false;
      const syncBaseline = options?.syncBaseline !== false;
      const previousSplitVisual = draftRef.current.splitVisual;
      if (manageUploadState) {
        setMediaUploadBusy(true, null);
      }
      try {
        const persistedSplitVisual = await persistSplitVisualDraftMeta(splitVisual);
        setDraft((current) =>
          current ? { ...current, splitVisual: persistedSplitVisual } : current,
        );
        if (syncBaseline) {
          setBaseline((current) =>
            current ? { ...current, splitVisual: persistedSplitVisual } : current,
          );
        }
        return persistedSplitVisual;
      } catch (err) {
        setDraft((current) =>
          current ? { ...current, splitVisual: previousSplitVisual } : current,
        );
        throw err;
      } finally {
        if (manageUploadState) {
          setMediaUploadBusy(false, null);
        }
      }
    },
    [persistSplitVisualDraftMeta, setMediaUploadBusy],
  );

  const handleSplitVisualConfigChange = useCallback(
    (splitVisual: FormSplitVisualConfig, options?: { persist?: boolean }) => {
      const compact = compactSplitVisual(splitVisual);
      if (options?.persist) {
        void applyPersistedSplitVisual(compact, { syncBaseline: false }).catch((err) => {
          showError(
            err instanceof Error ? err.message : MEDIA_PERSIST_FAILURE_MESSAGE,
            "No se pudo guardar el panel multimedia",
          );
        });
        return;
      }
      setDraft((current) => (current ? { ...current, splitVisual: compact } : current));
    },
    [applyPersistedSplitVisual, showError],
  );

  const commitMediaFile = useCallback(
    async (slot: FormMediaSlot, file: File) => {
      const sourceDraft = draftRef.current;
      if (!sourceDraft) {
        throw new Error("El borrador aún no está listo.");
      }
      let uploadedPath: string | undefined;
      const previousSplitVisual = sourceDraft.splitVisual;
      setMediaUploadBusy(true, slot);
      try {
        const uploaded = await adminUploadFormMedia(file);
        uploadedPath = uploaded.publicPath;
        const nextSplitVisual = applyUploadedFormMedia(sourceDraft.splitVisual, slot, uploaded);
        setDraft((current) => (current ? { ...current, splitVisual: nextSplitVisual } : current));
        setPendingMedia((prev) => {
          const next = { ...prev };
          delete next[slot];
          return next;
        });
        await applyPersistedSplitVisual(nextSplitVisual, {
          manageUploadState: false,
          syncBaseline: false,
        });
      } catch (err) {
        setDraft((current) =>
          current ? { ...current, splitVisual: previousSplitVisual } : current,
        );
        if (uploadedPath) {
          await adminDiscardFormMedia([uploadedPath]).catch(() => undefined);
        }
        if (!uploadedPath) {
          throw err;
        }
        if (err instanceof Error && err.message.includes("El servidor")) {
          throw err;
        }
        throw new Error(MEDIA_PERSIST_FAILURE_MESSAGE);
      } finally {
        setMediaUploadBusy(false, slot);
      }
    },
    [applyPersistedSplitVisual, setMediaUploadBusy],
  );

  const clearMediaSlot = useCallback(
    async (slot: FormMediaSlot) => {
      if (!draft) {
        throw new Error("El borrador aún no está listo.");
      }
      let nextSplitVisual: FormSplitVisualConfig;
      if (slot === "image") {
        nextSplitVisual = compactSplitVisual({
          enabled: true,
          mode: "image",
          image: undefined,
        });
      } else {
        nextSplitVisual = compactSplitVisual({
          enabled: true,
          mode: "video",
          video: undefined,
        });
      }
      await applyPersistedSplitVisual(nextSplitVisual, { syncBaseline: false });
      setPendingMedia((prev) => {
        const next = { ...prev };
        delete next[slot];
        return next;
      });
    },
    [applyPersistedSplitVisual, draft],
  );

  useEffect(() => {
    void (async () => {
      try {
        const loaded = await loadDraft();
        if (loaded?.bootstrap === "from_publication") {
          showSuccess(
            "Borrador restaurado",
            "Se recuperó el borrador desde la última versión publicada. La versión publicada no cambió.",
          );
        } else if (loaded?.bootstrap === "default") {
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

  const mediaPreviewUrls = useMemo(() => {
    const urls: Record<string, string> = {};
    if (pendingMedia.video) {
      urls.video = URL.createObjectURL(pendingMedia.video);
    }
    if (pendingMedia.image) {
      urls.image = URL.createObjectURL(pendingMedia.image);
    }
    return urls;
  }, [pendingMedia.video, pendingMedia.image]);

  useEffect(() => {
    return () => {
      for (const url of Object.values(mediaPreviewUrls)) {
        URL.revokeObjectURL(url);
      }
    };
  }, [mediaPreviewUrls]);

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
      return { config: compactSplitVisual(next), uploadedPaths };
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await adminDiscardFormMedia(uploadedPaths).catch(() => undefined);
      }
      throw err;
    }
  }

  async function syncDraftWithServer(mode: "save" | "publish") {
    if (!draft || !baseline) return;
    if (mediaUploading) {
      throw new Error(
        "Hay archivos multimedia en proceso de carga. Esperá a que terminen antes de guardar.",
      );
    }
    setBusy(true);
    let uploadedPaths: string[] = [];
    try {
      const validationBeforeUpload = validateDraft(draft, pendingMedia);
      if (validationBeforeUpload) {
        throw new Error(validationBeforeUpload);
      }
      setMediaUploadBusy(true, null);
      const uploadResult = await uploadPendingSplitVisual(draft.splitVisual);
      uploadedPaths = uploadResult.uploadedPaths;
      const splitVisual = reconcileSplitVisualForSave(
        uploadResult.config,
        baseline.splitVisual,
      );
      const validationError = validateDraft({ ...draft, splitVisual }, {});
      if (validationError) {
        throw new Error(validationError);
      }

      const payload = buildDraftSyncPayload(draft, baseline, fields, splitVisual);

      if (mode === "publish") {
        await adminFetch("/api/admin/form/publish", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        await revalidatePublishedFormCache();
        setAlert(null);
        showSuccess(
          "Cambios publicados",
          "La nueva versión del formulario y del panel visual está disponible en el sitio.",
        );
      } else {
        await adminFetch("/api/admin/form/draft/save", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setAlert(null);
        showSuccess(
          "Borrador guardado",
          "Los cambios quedaron en el borrador. El sitio público no cambió hasta que publiques.",
        );
      }

      setPendingMedia({});
      const reloaded = await loadDraft();
      const savedPath =
        splitVisual.mode === "image"
          ? splitVisual.image?.src
          : splitVisual.video?.src;
      if (savedPath && reloaded?.draft) {
        const persisted =
          reloaded.draft.splitVisual.mode === "image"
            ? reloaded.draft.splitVisual.image?.src
            : reloaded.draft.splitVisual.video?.src;
        if (persisted !== savedPath) {
          throw new Error(
            "El servidor no devolvió la referencia multimedia guardada. Revisá el almacenamiento de la API.",
          );
        }
      }
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await adminDiscardFormMedia(uploadedPaths).catch(() => undefined);
      }
      setAlert(null);
      showError(err instanceof Error ? err.message : "Error de API");
      throw err;
    } finally {
      setMediaUploadBusy(false, null);
      setBusy(false);
    }
  }

  function requestSaveDraft() {
    if (!draft || !baseline || !isDirty) return;
    if (mediaUploading) {
      showError(
        "Hay archivos multimedia en proceso de carga. Esperá a que terminen antes de guardar el borrador.",
      );
      return;
    }
    void syncDraftWithServer("save");
  }

  function requestPublish() {
    if (!draft || !baseline) return;
    if (mediaUploading) {
      showError(
        "Hay archivos multimedia en proceso de carga. Esperá a que terminen antes de publicar.",
      );
      return;
    }
    showAlert({
      title: "¿Publicar todos los cambios?",
      message:
        "Se guardará el borrador completo y el sitio público usará esta versión sin redeploy. Las solicitudes ya recibidas conservan su snapshot histórico.",
      variant: "default",
      confirmLabel: "Publicar cambios",
      cancelLabel: "Cancelar",
      showCancel: true,
      onConfirm: async () => {
        await syncDraftWithServer("publish");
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
    return <p className={f.loading}>Cargando formulario…</p>;
  }

  return (
    <section className={f.shell} aria-labelledby="admin-form-title">
      <header className={f.hero}>
        <div>
          <h1 id="admin-form-title" className={f.heroTitle}>
            Formulario de consultas
          </h1>
          <p className={f.heroSubtitle}>
            Configurá textos, multimedia y campos del formulario público. Los visitantes verán los cambios solo
            después de publicar.
          </p>
        </div>
        <div className={f.heroActions}>
          {isDirty ? (
            <span className={f.pendingPill} role="status">
              Cambios pendientes
            </span>
          ) : null}
          <button
            type="button"
            className={f.btnSecondary}
            disabled={busy || mediaUploading || !isDirty}
            onClick={requestSaveDraft}
          >
            Guardar borrador
          </button>
          <button
            type="button"
            className={f.btnPrimary}
            disabled={busy || mediaUploading || !isDirty}
            onClick={requestPublish}
          >
            Publicar cambios
          </button>
        </div>
      </header>

      <div className={f.tabBar} role="tablist" aria-label="Secciones del formulario">
        <button
          type="button"
          role="tab"
          id="form-tab-general"
          aria-selected={activeTab === "general"}
          aria-controls="form-panel-general"
          className={`${f.tab} ${activeTab === "general" ? f.tabActive : ""}`}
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
          className={`${f.tab} ${activeTab === "fields" ? f.tabActive : ""}`}
          disabled={busy}
          onClick={() => setActiveTab("fields")}
        >
          Campos
        </button>
      </div>

      {activeTab === "general" ? (
        <div className={f.panel} id="form-panel-general" role="tabpanel" aria-labelledby="form-tab-general">
          <div className={f.section}>
            <div className={f.sectionHead}>
              <h2 className={f.sectionTitle}>Contenido principal</h2>
            </div>
            <div className={f.grid2}>
              <LabelInput
                label="Título"
                value={draft.title}
                disabled={busy}
                onChange={(v) => updateDraft({ ...draft, title: v })}
              />
              <LabelInput
                label="Texto del botón de envío"
                value={draft.submitButtonText}
                disabled={busy}
                onChange={(v) => updateDraft({ ...draft, submitButtonText: v })}
              />
              <div className={f.span2}>
                <LabelTextarea
                  label="Descripción"
                  value={draft.description}
                  disabled={busy}
                  onChange={(v) => updateDraft({ ...draft, description: v })}
                />
              </div>
            </div>
          </div>

          <div className={f.section}>
            <div className={f.sectionHead}>
              <h2 className={f.sectionTitle}>Mensajes de envío</h2>
            </div>
            <div className={f.grid2}>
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
              <LabelInput
                label="Indicación de campos obligatorios"
                value={draft.requiredFieldsHint}
                disabled={busy}
                onChange={(v) => updateDraft({ ...draft, requiredFieldsHint: v })}
              />
            </div>
          </div>

          <div className={f.section}>
            <div className={f.sectionHead}>
              <h2 className={f.sectionTitle}>Consentimiento y privacidad</h2>
            </div>
            <div className={f.grid2}>
              <div className={f.span2}>
                <LabelInput
                  label="Texto de consentimiento"
                  value={draft.consentLabel ?? ""}
                  disabled={busy}
                  onChange={(v) => updateDraft({ ...draft, consentLabel: v || null })}
                />
              </div>
              <label className={`${f.checkRow} ${f.span2}`}>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={draft.consentRequired}
                  onChange={(e) => updateDraft({ ...draft, consentRequired: e.target.checked })}
                />
                Consentimiento obligatorio
              </label>
              <div className={f.span2}>
                <LabelTextarea
                  label="Ayuda de privacidad"
                  value={draft.consentHelperText ?? ""}
                  disabled={busy}
                  onChange={(v) => updateDraft({ ...draft, consentHelperText: v || null })}
                />
              </div>
            </div>
          </div>

          <SplitVisualMediaPanel
            disabled={busy}
            uploading={mediaUploading}
            uploadingSlot={activeMediaUploadSlot}
            config={draft.splitVisual}
            pending={pendingMedia}
            previewUrls={mediaPreviewUrls}
            onConfigChange={handleSplitVisualConfigChange}
            onPendingChange={setPendingMedia}
            onCommitMediaFile={commitMediaFile}
            onClearMediaSlot={clearMediaSlot}
          />
        </div>
      ) : (
        <div className={f.fieldsLayout} id="form-panel-fields" role="tabpanel" aria-labelledby="form-tab-fields">
          <div className={f.panel}>
            <div className={f.rowBetween}>
              <h2 className={f.panelTitle}>Campos del formulario</h2>
              <button type="button" className={f.btnSecondary} disabled={busy} onClick={createFieldLocal}>
                + Agregar campo
              </button>
            </div>
            <ul className={f.fieldList}>
              {fields.map((field) => (
                <li
                  key={field.id}
                  className={`${f.fieldCard} ${selectedId === field.id ? f.fieldCardActive : ""} ${!field.enabled ? f.fieldCardMuted : ""}`}
                  draggable={!busy}
                  onDragStart={() => setDraggingId(field.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (busy || !draggingId || draggingId === field.id) return;
                    const ids = fields.map((item) => item.id);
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
                    className={f.fieldPick}
                    disabled={busy}
                    onClick={() => setSelectedId(field.id)}
                  >
                    <span className={f.dragHandle} aria-hidden="true">
                      ⋮⋮
                    </span>
                    <span className={f.fieldPickMain}>
                      <span className={f.fieldPickTitle}>{field.label}</span>
                      <span className={f.fieldPickMeta}>
                        <span className={`${f.badge} ${f.badgeBlue}`}>{fieldTypeLabel(field.type)}</span>
                        {field.required ? (
                          <span className={`${f.badge} ${f.badgeRequired}`}>Obligatorio</span>
                        ) : (
                          <span className={f.badge}>Opcional</span>
                        )}
                        {!field.enabled ? <span className={f.badge}>Inactivo</span> : null}
                        {fieldNeedsOptions(field.type) ? (
                          <span className={f.badge}>{field.options.length} opciones</span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={f.panel}>
            <h2 className={f.panelTitle}>Editar campo</h2>
            {!selected ? (
              <div className={f.emptyEditor}>
                <strong>Seleccioná un campo</strong>
                Elegí un ítem de la lista para editar su tipo, etiquetas y opciones.
              </div>
            ) : (
              <FieldEditor
                key={selected.id}
                field={selected}
                disabled={busy}
                onChange={(next) => {
                  updateDraft({
                    ...draft,
                    fields: draft.fields.map((item) => (item.id === next.id ? next : item)),
                  });
                }}
                onRemove={() => removeFieldLocal(selected.id)}
              />
            )}
          </div>
        </div>
      )}

      {busy ? (
        <p className={f.busyBar} aria-live="polite">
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
    <div className={f.editorGrid}>
      <div className={`${f.editorGroup} ${f.editorFull}`}>
        <p className={f.editorGroupTitle}>Texto visible</p>
        <div className={f.grid2}>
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
          <div className={f.span2}>
            <LabelTextarea
              label="Descripción (ayuda bajo el campo)"
              value={field.description ?? ""}
              disabled={disabled}
              onChange={(v) => onChange({ ...field, description: v || null })}
            />
          </div>
        </div>
      </div>

      <div className={`${f.editorGroup} ${f.editorFull}`}>
        <p className={f.editorGroupTitle}>Comportamiento</p>
        <div className={f.grid2}>
          <label className={f.field}>
            Tipo de campo
            <select
              className={f.control}
              value={field.type}
              disabled={disabled}
              onChange={(e) => onChange({ ...field, type: e.target.value as FieldType })}
            >
              {FIELD_TYPES_ORDERED.map((type) => (
                <option key={type} value={type}>
                  {fieldTypeLabel(type)}
                </option>
              ))}
            </select>
          </label>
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
          <label className={f.checkRow}>
            <input
              type="checkbox"
              disabled={disabled}
              checked={field.required}
              onChange={(e) => onChange({ ...field, required: e.target.checked })}
            />
            Campo obligatorio
          </label>
          <label className={f.checkRow}>
            <input
              type="checkbox"
              disabled={disabled}
              checked={field.enabled}
              onChange={(e) => onChange({ ...field, enabled: e.target.checked })}
            />
            Activo en el formulario público
          </label>
        </div>
      </div>

      {hasOptions ? (
        <div className={f.editorFull}>
          <OptionsEditor
            fieldType={field.type}
            disabled={disabled}
            options={field.options}
            onChange={(options) => onChange({ ...field, options })}
          />
        </div>
      ) : null}

      <div className={f.editorFull}>
        <button type="button" className={f.btnDanger} disabled={disabled} onClick={onRemove}>
          Quitar campo (se aplica al publicar)
        </button>
      </div>
    </div>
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
    <div className={f.editorGroup}>
      <p className={f.editorGroupTitle}>Opciones de la lista</p>
      {options.length === 0 ? (
        <p className={f.sectionHint}>Sin opciones. Agregá al menos una antes de publicar.</p>
      ) : null}
      <div className={f.optionList}>
        {options.map((opt, index) => (
          <div key={`${opt.value}-${index}`} className={f.optionItem}>
            <input
              className={f.control}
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
            <label className={f.checkRow}>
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
            <div className={f.optionOrder}>
              <button
                type="button"
                className={f.btnSecondary}
                disabled={disabled || index === 0}
                onClick={() => move(index, -1)}
                aria-label="Subir opción"
              >
                ↑
              </button>
              <button
                type="button"
                className={f.btnSecondary}
                disabled={disabled || index === options.length - 1}
                onClick={() => move(index, 1)}
                aria-label="Bajar opción"
              >
                ↓
              </button>
            </div>
            <button
              type="button"
              className={f.btnSecondary}
              disabled={disabled}
              onClick={() => onChange(options.filter((_, i) => i !== index))}
            >
              Quitar
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className={f.btnSecondary}
        disabled={disabled}
        onClick={() => {
          const defaultLabel = "Nueva opción";
          const existing = options.map((o) => o.value);
          const value = hideValue ? uniqueOptionValue(defaultLabel, existing) : `opt_${Date.now()}`;
          onChange([
            ...options,
            { label: defaultLabel, value, position: options.length, enabled: true },
          ]);
        }}
      >
        + Agregar opción
      </button>
    </div>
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
    <label className={f.field}>
      {label}
      <input
        className={f.control}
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
    <label className={f.field}>
      {label}
      <textarea
        className={`${f.control} ${f.textarea}`}
        rows={3}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}