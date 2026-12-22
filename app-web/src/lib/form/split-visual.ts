import { getPublicApiBaseUrl, joinApiUrl } from "@/config/api";

export type FormSplitVisualMode = "video" | "image" | "none";

export type FormSplitVisualConfig = {
  enabled: boolean;
  mode: FormSplitVisualMode;
  video?: { src: string; width: number; height: number };
  poster?: { src: string; width: number; height: number; alt: string };
  image?: { src: string; width: number; height: number; alt: string };
};

export function resolveFormMediaUrl(src: string): string {
  if (!src) return src;
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  if (src.startsWith("/api/public/form-media")) {
    const base = getPublicApiBaseUrl();
    return base ? joinApiUrl(base, src) : src;
  }
  return src;
}

export function splitVisualActive(config: FormSplitVisualConfig | null | undefined): boolean {
  if (!config?.enabled || config.mode === "none") return false;
  if (config.mode === "image") return Boolean(config.image?.src);
  return Boolean(config.video?.src);
}

/** Deja solo las propiedades del modo activo para evitar referencias obsoletas en borrador/publicación. */
export function isPersistableFormMediaSrc(src: string | undefined | null): src is string {
  if (!src || typeof src !== "string") return false;
  if (src.startsWith("blob:")) return false;
  return src.startsWith("/api/public/form-media/") || src.startsWith("/") || src.startsWith("http");
}

export function applyUploadedFormMedia(
  config: FormSplitVisualConfig,
  slot: "image" | "video",
  uploaded: { publicPath: string; width: number; height: number; kind: "image" | "video"; alt?: string },
): FormSplitVisualConfig {
  if (slot === "image") {
    return compactSplitVisual({
      enabled: true,
      mode: "image",
      image: {
        src: uploaded.publicPath,
        width: uploaded.width,
        height: uploaded.height,
        alt: config.image?.alt ?? uploaded.alt ?? "",
      },
    });
  }
  return compactSplitVisual({
    enabled: true,
    mode: "video",
    video: {
      src: uploaded.publicPath,
      width: uploaded.width,
      height: uploaded.height,
    },
  });
}

export function compactSplitVisual(config: FormSplitVisualConfig): FormSplitVisualConfig {
  if (!config.enabled || config.mode === "none") {
    return { enabled: false, mode: "none" };
  }
  if (config.mode === "image") {
    return {
      enabled: true,
      mode: "image",
      image: config.image,
    };
  }
  return {
    enabled: true,
    mode: "video",
    video: config.video,
  };
}

function hasPersistableActiveMedia(config: FormSplitVisualConfig): boolean {
  const compact = compactSplitVisual(config);
  if (!compact.enabled || compact.mode === "none") {
    return false;
  }
  if (compact.mode === "image") {
    return isPersistableFormMediaSrc(compact.image?.src);
  }
  return isPersistableFormMediaSrc(compact.video?.src);
}

/**
 * Evita que un guardado completo del formulario borre multimedia ya persistida en el servidor
 * por cambios locales del panel (cambiar pestaña Imagen/Video sin subir archivo, etc.).
 */
export function reconcileSplitVisualForSave(
  draftConfig: FormSplitVisualConfig,
  persistedBaseline: FormSplitVisualConfig,
): FormSplitVisualConfig {
  const next = compactSplitVisual(draftConfig);
  const baseline = compactSplitVisual(persistedBaseline);
  const nextPersistable = hasPersistableActiveMedia(next);
  const baselinePersistable = hasPersistableActiveMedia(baseline);

  if (baselinePersistable && !nextPersistable) {
    return baseline;
  }

  if (
    baselinePersistable &&
    nextPersistable &&
    next.mode !== baseline.mode &&
    next.mode === "image" &&
    !isPersistableFormMediaSrc(next.image?.src) &&
    isPersistableFormMediaSrc(baseline.image?.src)
  ) {
    return baseline;
  }

  if (
    baselinePersistable &&
    nextPersistable &&
    next.mode !== baseline.mode &&
    next.mode === "video" &&
    !isPersistableFormMediaSrc(next.video?.src) &&
    isPersistableFormMediaSrc(baseline.video?.src)
  ) {
    return baseline;
  }

  return next;
}

export type PendingSplitMediaKeys = "video" | "image";

/** Prioriza la referencia persistida; el blob local solo mientras se sube el archivo. */
export function resolveSplitVisualPreviewSrc(
  mode: FormSplitVisualMode,
  slot: PendingSplitMediaKeys,
  config: FormSplitVisualConfig,
  pendingPreviewUrl: string | undefined,
): string | undefined {
  if (slot === "image" && mode === "image" && isPersistableFormMediaSrc(config.image?.src)) {
    return resolveFormMediaUrl(config.image.src);
  }
  if (slot === "video" && mode === "video" && isPersistableFormMediaSrc(config.video?.src)) {
    return resolveFormMediaUrl(config.video.src);
  }
  if (pendingPreviewUrl) {
    return pendingPreviewUrl;
  }
  if (slot === "image" && mode === "image" && config.image?.src) {
    return resolveFormMediaUrl(config.image.src);
  }
  if (slot === "video" && mode === "video" && config.video?.src) {
    return resolveFormMediaUrl(config.video.src);
  }
  return undefined;
}