export type FormSplitVisualMode = "video" | "image" | "none";

export type FormSplitVisualConfig = {
  enabled: boolean;
  mode: FormSplitVisualMode;
  video?: {
    src: string;
    width: number;
    height: number;
  };
  poster?: {
    src: string;
    width: number;
    height: number;
    alt: string;
  };
  image?: {
    src: string;
    width: number;
    height: number;
    alt: string;
  };
};

export const DEFAULT_SPLIT_VISUAL: FormSplitVisualConfig = {
  enabled: true,
  mode: "video",
  video: {
    src: "/video/form-split-tierra.mp4",
    width: 800,
    height: 1120,
  },
  poster: {
    src: "/images/form-split-tiger-1200-action.webp",
    width: 731,
    height: 1024,
    alt: "Motocicleta Triumph Tiger 1200 en ruta de tierra",
  },
};

export function parseSplitVisual(raw: unknown): FormSplitVisualConfig | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  return raw as FormSplitVisualConfig;
}