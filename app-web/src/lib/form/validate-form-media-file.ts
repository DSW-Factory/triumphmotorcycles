import {
  aspectRatioMatches,
  FORM_SPLIT_MEDIA_SPEC,
} from "@/lib/form/split-visual-media-spec";

export type FormMediaSlot = "image" | "video" | "poster";

export type ValidatedMediaMeta = {
  width: number;
  height: number;
  durationSeconds?: number;
};

function mimeForSlot(file: File, slot: FormMediaSlot): boolean {
  if (slot === "video") {
    return FORM_SPLIT_MEDIA_SPEC.video.accept.split(",").includes(file.type);
  }
  return FORM_SPLIT_MEDIA_SPEC.image.accept.split(",").includes(file.type);
}

function maxBytesForSlot(slot: FormMediaSlot): number {
  return slot === "video"
    ? FORM_SPLIT_MEDIA_SPEC.video.maxBytes
    : FORM_SPLIT_MEDIA_SPEC.image.maxBytes;
}

function loadImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen. El archivo puede estar dañado."));
    };
    img.src = url;
  });
}

function loadVideoMeta(file: File): Promise<{ width: number; height: number; durationSeconds: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const durationSeconds = Number.isFinite(video.duration) ? video.duration : 0;
      const width = video.videoWidth;
      const height = video.videoHeight;
      URL.revokeObjectURL(url);
      if (width <= 0 || height <= 0) {
        reject(new Error("No se pudieron leer las dimensiones del video."));
        return;
      }
      resolve({ width, height, durationSeconds });
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer el video. Probá con otro formato o exportación."));
    };
    video.src = url;
  });
}

function validateDimensions(
  slot: FormMediaSlot,
  width: number,
  height: number,
): string | null {
  const { minWidth, minHeight, aspectWidth, aspectHeight, recommendedWidth, recommendedHeight } =
    FORM_SPLIT_MEDIA_SPEC;
  if (width < minWidth || height < minHeight) {
    return `El archivo debe medir al menos ${minWidth}×${minHeight} píxeles.`;
  }
  if (!aspectRatioMatches(width, height)) {
    return `La proporción debe ser cercana a ${aspectWidth}:${aspectHeight} (recomendado ${recommendedWidth}×${recommendedHeight}).`;
  }
  return null;
}

export async function validateFormMediaFile(
  file: File,
  slot: FormMediaSlot,
): Promise<{ ok: true; meta: ValidatedMediaMeta } | { ok: false; message: string }> {
  if (!mimeForSlot(file, slot)) {
    const labels =
      slot === "video"
        ? FORM_SPLIT_MEDIA_SPEC.video.labels
        : FORM_SPLIT_MEDIA_SPEC.image.labels;
    return {
      ok: false,
      message: `Formato no admitido. Usá ${labels}.`,
    };
  }

  const maxBytes = maxBytesForSlot(slot);
  if (file.size > maxBytes) {
    return {
      ok: false,
      message: `El archivo supera el tamaño máximo (${slot === "video" ? "40 MB" : "5 MB"}).`,
    };
  }

  try {
    if (slot === "video") {
      const meta = await loadVideoMeta(file);
      const dimErr = validateDimensions(slot, meta.width, meta.height);
      if (dimErr) {
        return { ok: false, message: dimErr };
      }
      if (meta.durationSeconds > FORM_SPLIT_MEDIA_SPEC.video.maxDurationSeconds) {
        return {
          ok: false,
          message: `El video no puede superar ${FORM_SPLIT_MEDIA_SPEC.video.maxDurationSeconds} segundos.`,
        };
      }
      return {
        ok: true,
        meta: {
          width: meta.width,
          height: meta.height,
          durationSeconds: meta.durationSeconds,
        },
      };
    }

    const dims = await loadImageDimensions(file);
    const dimErr = validateDimensions(slot, dims.width, dims.height);
    if (dimErr) {
      return { ok: false, message: dimErr };
    }
    return { ok: true, meta: { width: dims.width, height: dims.height } };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "No se pudo validar el archivo.",
    };
  }
}