import { withBasePath } from "@/config/site";

/**
 * Panel visual izquierdo del formulario (escritorio).
 * Video en loop en `/public/video/`; póster estático en `/public/images/form-split-*`.
 */
export const formSplitVisual = {
  enabled: true,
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
} as const;

export function formSplitVisualEnabled(): boolean {
  return formSplitVisual.enabled;
}

export function formSplitVideoSrc(): string {
  return withBasePath(formSplitVisual.video.src);
}

export function formSplitPosterSrc(): string {
  return withBasePath(formSplitVisual.poster.src);
}