/**
 * Especificaciones del panel lateral del formulario (columna visual, object-fit: cover).
 * Las dimensiones recomendadas son orientativas; no se rechazan archivos por proporción o tamaño en px.
 */
export const FORM_SPLIT_MEDIA = {
  aspectWidth: 5,
  aspectHeight: 7,
  recommendedWidth: 800,
  recommendedHeight: 1120,
  image: {
    maxBytes: 5 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp"] as const,
    extensions: [".jpg", ".jpeg", ".png", ".webp"] as const,
  },
  video: {
    maxBytes: 40 * 1024 * 1024,
    mimeTypes: ["video/mp4", "video/webm"] as const,
    extensions: [".mp4", ".webm"] as const,
  },
} as const;

export type FormMediaImageCheck = {
  width: number;
  height: number;
};

/** Valida que la imagen se haya decodificado con dimensiones positivas (integridad). */
export function validateDecodedImageDimensions(width: number, height: number): string | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return "No se pudieron leer las dimensiones de la imagen.";
  }
  return null;
}

export function userMessageForMediaCode(code: string): string | undefined {
  const map: Record<string, string> = {
    FILE_REQUIRED: "No se recibió ningún archivo.",
    FILE_TOO_LARGE: "El archivo supera el tamaño máximo permitido.",
    FILE_TYPE_INVALID: "Formato no permitido para este panel.",
    FILE_DECODE_FAILED: "No se pudo leer el archivo. Probá con otro export o formato.",
    FILE_DIMENSIONS_INVALID: "No se pudo validar el archivo de imagen.",
  };
  return map[code];
}