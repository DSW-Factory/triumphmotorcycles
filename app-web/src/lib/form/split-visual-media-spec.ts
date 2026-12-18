/**
 * Especificaciones del panel lateral — debe coincidir con api/src/form/form-media-rules.ts
 */
export const FORM_SPLIT_MEDIA_SPEC = {
  aspectWidth: 5,
  aspectHeight: 7,
  recommendedWidth: 800,
  recommendedHeight: 1120,
  minWidth: 800,
  minHeight: 1120,
  aspectRatioTolerance: 0.06,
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

export const TARGET_ASPECT_RATIO =
  FORM_SPLIT_MEDIA_SPEC.aspectWidth / FORM_SPLIT_MEDIA_SPEC.aspectHeight;

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${Math.round(bytes / (1024 * 1024))} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

export function aspectRatioMatches(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return false;
  const ratio = width / height;
  const delta = Math.abs(ratio - TARGET_ASPECT_RATIO) / TARGET_ASPECT_RATIO;
  return delta <= FORM_SPLIT_MEDIA_SPEC.aspectRatioTolerance;
}