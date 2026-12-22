"use client";

import type { DragEvent, HTMLAttributes, RefObject } from "react";
import { useId, useRef, useState } from "react";
import type { FormSplitVisualConfig } from "@/lib/form/split-visual";
import {
  compactSplitVisual,
  isPersistableFormMediaSrc,
  resolveSplitVisualPreviewSrc,
} from "@/lib/form/split-visual";
import {
  FORM_SPLIT_MEDIA_SPEC,
  formatBytes,
} from "@/lib/form/split-visual-media-spec";
import {
  validateFormMediaFile,
  type FormMediaSlot,
} from "@/lib/form/validate-form-media-file";
import type { PendingMediaFiles } from "@/components/admin/form-builder-types";
import f from "@/components/admin/FormBuilder.module.css";

type SplitVisualMediaPanelProps = {
  config: FormSplitVisualConfig;
  pending: PendingMediaFiles;
  previewUrls: Record<string, string>;
  disabled: boolean;
  uploading: boolean;
  uploadingSlot: FormMediaSlot | null;
  onConfigChange: (config: FormSplitVisualConfig, options?: { persist?: boolean }) => void;
  onPendingChange: React.Dispatch<React.SetStateAction<PendingMediaFiles>>;
  onCommitMediaFile: (slot: FormMediaSlot, file: File) => Promise<void>;
  onClearMediaSlot: (slot: FormMediaSlot) => Promise<void>;
};

function specLines(slot: FormMediaSlot): string[] {
  const { recommendedWidth, recommendedHeight, aspectWidth, aspectHeight } = FORM_SPLIT_MEDIA_SPEC;
  if (slot === "video") {
    return [
      `Formatos: ${FORM_SPLIT_MEDIA_SPEC.video.labels}`,
      `Orientativo: ${recommendedWidth}×${recommendedHeight} px (${aspectWidth}:${aspectHeight}); otras proporciones se adaptan al panel`,
      `Duración máxima: ${FORM_SPLIT_MEDIA_SPEC.video.maxDurationSeconds} s`,
      `Tamaño máximo: ${formatBytes(FORM_SPLIT_MEDIA_SPEC.video.maxBytes)}`,
    ];
  }
  return [
    `Formatos: ${FORM_SPLIT_MEDIA_SPEC.image.labels}`,
    `Orientativo: ${recommendedWidth}×${recommendedHeight} px (${aspectWidth}:${aspectHeight}); otras proporciones se adaptan al panel`,
    `Tamaño máximo: ${formatBytes(FORM_SPLIT_MEDIA_SPEC.image.maxBytes)}`,
  ];
}

export function SplitVisualMediaPanel({
  config,
  pending,
  previewUrls,
  disabled,
  uploading,
  uploadingSlot,
  onConfigChange,
  onPendingChange,
  onCommitMediaFile,
  onClearMediaSlot,
}: SplitVisualMediaPanelProps) {
  const [slotErrors, setSlotErrors] = useState<Partial<Record<FormMediaSlot, string>>>({});
  const [validatingSlot, setValidatingSlot] = useState<FormMediaSlot | null>(null);
  const [dragSlot, setDragSlot] = useState<FormMediaSlot | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();

  const panelOn = config.enabled;
  const typeChosen = config.mode === "image" || config.mode === "video";

  const previewVideo = resolveSplitVisualPreviewSrc(
    config.mode,
    "video",
    config,
    previewUrls.video,
  );
  const previewImage = resolveSplitVisualPreviewSrc(
    config.mode,
    "image",
    config,
    previewUrls.image,
  );

  function setPanelEnabled(enabled: boolean) {
    if (!enabled) {
      setSlotErrors({});
      onPendingChange({});
      onConfigChange(compactSplitVisual({ enabled: false, mode: "none" }), { persist: true });
      return;
    }
    onConfigChange({ enabled: true, mode: "none" });
  }

  function chooseContentType(mode: "image" | "video") {
    setSlotErrors({});
    onPendingChange({});
    const next: FormSplitVisualConfig = { enabled: true, mode };
    if (mode === "image" && config.image?.src) {
      next.image = config.image;
    }
    if (mode === "video" && config.video?.src) {
      next.video = config.video;
    }
    onConfigChange(compactSplitVisual(next));
  }

  function switchContentType(mode: "image" | "video") {
    if (config.mode === mode) return;
    chooseContentType(mode);
  }

  async function acceptFile(slot: FormMediaSlot, file: File | undefined) {
    if (!file || disabled || uploading) return;
    setValidatingSlot(slot);
    const result = await validateFormMediaFile(file, slot);
    setValidatingSlot(null);
    if (!result.ok) {
      setSlotErrors((prev) => ({ ...prev, [slot]: result.message }));
      return;
    }
    setSlotErrors((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
    onPendingChange((prev) => ({ ...prev, [slot]: file }));
    try {
      await onCommitMediaFile(slot, file);
    } catch (err) {
      onPendingChange((prev) => {
        const next = { ...prev };
        delete next[slot];
        return next;
      });
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: err instanceof Error ? err.message : "No se pudo guardar el archivo.",
      }));
    }
  }

  async function clearSlot(slot: FormMediaSlot) {
    if (disabled || uploading) return;
    setSlotErrors((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
    try {
      await onClearMediaSlot(slot);
    } catch (err) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: err instanceof Error ? err.message : "No se pudo quitar el archivo.",
      }));
    }
  }

  function slotPersistedSrc(slot: FormMediaSlot): string | undefined {
    if (slot === "image") return config.image?.src;
    return config.video?.src;
  }

  function slotStatus(slot: FormMediaSlot): string | null {
    if (validatingSlot === slot) {
      return "Validando archivo…";
    }
    const slotUploading = uploading && (uploadingSlot === slot || Boolean(pending[slot]));
    if (slotUploading) {
      return "Subiendo al servidor y guardando en el borrador…";
    }
    if (uploading && uploadingSlot === null) {
      return "Guardando cambios multimedia…";
    }
    if (pending[slot]) {
      return "Preparando carga…";
    }
    if (isPersistableFormMediaSrc(slotPersistedSrc(slot))) {
      return "Archivo almacenado en el servidor (referencia guardada en el borrador).";
    }
    return null;
  }

  function renderDropzone(slot: FormMediaSlot, inputRef: RefObject<HTMLInputElement | null>) {
    const accept =
      slot === "video"
        ? FORM_SPLIT_MEDIA_SPEC.video.accept
        : FORM_SPLIT_MEDIA_SPEC.image.accept;
    const busy = validatingSlot === slot || (uploading && (uploadingSlot === slot || Boolean(pending[slot])));
    const error = slotErrors[slot];
    const status = slotStatus(slot);
    const label = slot === "video" ? "Video" : "Imagen";

    return (
      <div className={f.mediaUploadBlock}>
        <ul className={f.mediaSpecList}>
          {specLines(slot).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <MediaDropZone
          className={`${f.mediaDropzone} ${dragSlot === slot ? f.mediaDropzoneActive : ""} ${error ? f.mediaDropzoneError : ""}`}
          onDragOver={(e: DragEvent<HTMLDivElement>) => {
            e.preventDefault();
            if (!disabled && !busy) setDragSlot(slot);
          }}
          onDragLeave={() => setDragSlot((current) => (current === slot ? null : current))}
          onDrop={(e: DragEvent<HTMLDivElement>) => {
            e.preventDefault();
            setDragSlot(null);
            if (disabled || busy) return;
            const file = e.dataTransfer.files?.[0];
            void acceptFile(slot, file);
          }}
        >
          <p className={f.mediaDropzoneTitle}>{label}</p>
          <p className={f.mediaDropzoneHint}>
            Arrastrá un archivo aquí o elegilo desde tu dispositivo
          </p>
          <button
            type="button"
            className={f.mediaPickBtn}
            disabled={disabled || busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? "Procesando…" : "Elegir archivo"}
          </button>
          <input
            ref={inputRef}
            id={`${baseId}-${slot}`}
            type="file"
            className={f.srOnly}
            accept={accept}
            disabled={disabled || busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              void acceptFile(slot, file);
              e.target.value = "";
            }}
          />
        </MediaDropZone>
        {error ? (
          <p className={f.mediaError} role="alert">
            {error}
          </p>
        ) : status ? (
          <p className={f.mediaUploadBar} role="status">
            {status}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={f.mediaBlock}>
      <div className={f.sectionHead}>
        <h2 className={f.sectionTitle}>Panel multimedia lateral</h2>
        <p className={f.sectionHint}>
          Contenido visual junto al formulario público (columna izquierda en escritorio)
        </p>
      </div>

      <label className={f.checkRow}>
        <input
          type="checkbox"
          disabled={disabled || uploading}
          checked={panelOn}
          onChange={(e) => setPanelEnabled(e.target.checked)}
        />
        Mostrar panel multimedia junto al formulario
      </label>

      {panelOn ? (
        <div className={f.mediaFlow}>
          {!typeChosen ? (
            <div className={f.mediaTypeGrid} role="radiogroup" aria-label="Tipo de contenido">
              <button
                type="button"
                role="radio"
                aria-checked={false}
                className={f.mediaTypeCard}
                disabled={disabled || uploading}
                onClick={() => chooseContentType("image")}
              >
                <span className={f.mediaTypeLabel}>Imagen</span>
                <span className={f.mediaTypeDesc}>
                  Fotografía estática en el panel (proporción orientativa {FORM_SPLIT_MEDIA_SPEC.aspectWidth}:
                  {FORM_SPLIT_MEDIA_SPEC.aspectHeight})
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={false}
                className={f.mediaTypeCard}
                disabled={disabled || uploading}
                onClick={() => chooseContentType("video")}
              >
                <span className={f.mediaTypeLabel}>Video</span>
                <span className={f.mediaTypeDesc}>Video en loop en el panel lateral</span>
              </button>
            </div>
          ) : (
            <>
              <div className={f.mediaTypeSwitch} role="tablist" aria-label="Cambiar tipo de contenido">
                <button
                  type="button"
                  role="tab"
                  aria-selected={config.mode === "image"}
                  className={`${f.mediaTypeTab} ${config.mode === "image" ? f.mediaTypeTabActive : ""}`}
                  disabled={disabled || uploading}
                  onClick={() => switchContentType("image")}
                >
                  Imagen
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={config.mode === "video"}
                  className={`${f.mediaTypeTab} ${config.mode === "video" ? f.mediaTypeTabActive : ""}`}
                  disabled={disabled || uploading}
                  onClick={() => switchContentType("video")}
                >
                  Video
                </button>
              </div>

              {config.mode === "image" ? (
                <div className={f.mediaModePanel}>
                  {renderDropzone("image", imageInputRef)}
                  {previewImage ? (
                    <div className={f.mediaPreviewWrap}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        key={previewImage}
                        className={f.mediaPreview}
                        src={previewImage}
                        alt={config.image?.alt ?? "Vista previa"}
                      />
                      <button
                        type="button"
                        className={f.mediaRemoveBtn}
                        disabled={disabled || uploading}
                        onClick={() => void clearSlot("image")}
                      >
                        Quitar imagen
                      </button>
                    </div>
                  ) : null}
                  <LabelInputCompact
                    label="Texto alternativo"
                    value={config.image?.alt ?? ""}
                    disabled={disabled || uploading}
                    onChange={(alt) => {
                      if (!config.image?.src) return;
                      onConfigChange(
                        {
                          ...config,
                          enabled: true,
                          mode: "image",
                          image: { ...config.image, alt },
                        },
                        { persist: true },
                      );
                    }}
                  />
                </div>
              ) : (
                <div className={f.mediaModePanel}>
                  {renderDropzone("video", videoInputRef)}
                  {previewVideo ? (
                    <div className={f.mediaPreviewWrap}>
                      <video
                        key={previewVideo}
                        className={f.mediaPreview}
                        src={previewVideo}
                        controls
                        muted
                      />
                      <button
                        type="button"
                        className={f.mediaRemoveBtn}
                        disabled={disabled || uploading}
                        onClick={() => void clearSlot("video")}
                      >
                        Quitar video
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function MediaDropZone({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  );
}

function LabelInputCompact({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className={f.field}>
      {label}
      <input
        className={f.control}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}