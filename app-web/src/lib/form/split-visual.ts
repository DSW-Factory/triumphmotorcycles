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