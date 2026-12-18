/**
 * Especificaciones del panel lateral del formulario (columna visual, object-fit: cover).
 * Alineado con formSplitVisual (800×1120) y LeadForm.module.css (proporción ~5:7).
 */
export const FORM_SPLIT_MEDIA = {
  aspectWidth: 5,
  aspectHeight: 7,
  recommendedWidth: 800,
  recommendedHeight: 1120,
  minWidth: 800,
  minHeight: 1120,
  /** Tolerancia en proporción (p. ej. 731×1024 del póster de campaña). */
  aspectRatioTolerance: 0.06,
  image: {
    maxBytes: 5 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp"] as const,
    extensions: [".jpg", ".jpeg", ".png", ".webp"] as const,
  },
  video: {
    maxBytes: 40 * 1024 * 1024,
    mimeTypes: ["video/mp4", "video/webm"] as const,
    extensions: [".mp4", ".webm"] as const,
    /** Sin validación de duración en el servidor (no hay ffprobe en el stack). */
  },
} as const;

export const TARGET_ASPECT_RATIO = FORM_SPLIT_MEDIA.aspectWidth / FORM_SPLIT_MEDIA.aspectHeight;

export type FormMediaImageCheck = {
  width: number;
  height: number;
};

export function aspectRatioMatches(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return false;
  const ratio = width / height;
  const delta = Math.abs(ratio - TARGET_ASPECT_RATIO) / TARGET_ASPECT_RATIO;
  return delta <= FORM_SPLIT_MEDIA.aspectRatioTolerance;
}

export function validateImageDimensions(width: number, height: number): string | null {
  if (width < FORM_SPLIT_MEDIA.minWidth || height < FORM_SPLIT_MEDIA.minHeight) {
    return `La imagen debe medir al menos ${FORM_SPLIT_MEDIA.minWidth}×${FORM_SPLIT_MEDIA.minHeight} píxeles.`;
  }
  if (!aspectRatioMatches(width, height)) {
    return `La proporción debe ser cercana a ${FORM_SPLIT_MEDIA.aspectWidth}:${FORM_SPLIT_MEDIA.aspectHeight} (recomendado ${FORM_SPLIT_MEDIA.recommendedWidth}×${FORM_SPLIT_MEDIA.recommendedHeight}).`;
  }
  return null;
}

export function userMessageForMediaCode(code: string): string | undefined {
  const map: Record<string, string> = {
    FILE_REQUIRED: "No se recibió ningún archivo.",
    FILE_TOO_LARGE: "El archivo supera el tamaño máximo permitido.",
    FILE_TYPE_INVALID: "Formato no permitido para este panel.",
    FILE_DECODE_FAILED: "No se pudo leer el archivo. Probá con otro export o formato.",
    FILE_DIMENSIONS_INVALID: "Las dimensiones o la proporción no son válidas para el panel lateral.",
  };
  return map[code];
}