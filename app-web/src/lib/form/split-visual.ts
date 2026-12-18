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
    poster: config.poster,
  };
}

export type PendingSplitMediaKeys = "video" | "poster" | "image";

/** Prioriza blob local (archivo pendiente) sobre la URL guardada para la vista previa del admin. */
export function resolveSplitVisualPreviewSrc(
  mode: FormSplitVisualMode,
  slot: PendingSplitMediaKeys,
  config: FormSplitVisualConfig,
  pendingPreviewUrl: string | undefined,
): string | undefined {
  if (pendingPreviewUrl) {
    return pendingPreviewUrl;
  }
  if (slot === "image" && mode === "image" && config.image?.src) {
    return resolveFormMediaUrl(config.image.src);
  }
  if (slot === "video" && mode === "video" && config.video?.src) {
    return resolveFormMediaUrl(config.video.src);
  }
  if (slot === "poster" && mode === "video" && config.poster?.src) {
    return resolveFormMediaUrl(config.poster.src);
  }
  return undefined;
}