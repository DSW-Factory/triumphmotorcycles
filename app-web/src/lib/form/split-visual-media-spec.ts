/**
 * Especificaciones del panel lateral — orientativas en UI; validación solo por formato, tamaño e integridad.
 * Tamaños máximos alineados con api/src/form/form-media-rules.ts
 */
export const FORM_SPLIT_MEDIA_SPEC = {
  aspectWidth: 5,
  aspectHeight: 7,
  recommendedWidth: 800,
  recommendedHeight: 1120,
  image: {
    maxBytes: 5 * 1024 * 1024,
    accept: "image/jpeg,image/png,image/webp",
    labels: "JPEG, PNG o WebP",
  },
  video: {
    maxBytes: 40 * 1024 * 1024,
    accept: "video/mp4,video/webm",
    labels: "MP4 o WebM",
    maxDurationSeconds: 120,
  },
} as const;

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${Math.round(bytes / (1024 * 1024))} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}