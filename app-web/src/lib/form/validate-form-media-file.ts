import { FORM_SPLIT_MEDIA_SPEC } from "@/lib/form/split-visual-media-spec";

export type FormMediaSlot = "image" | "video";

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
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        reject(new Error("No se pudieron leer las dimensiones de la imagen."));
        return;
      }
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen. El archivo puede estar dañado."));
    };
    img.src = url;
  });
}

function loadVideoMeta(
  file: File,
): Promise<{ width: number; height: number; durationSeconds: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const durationSeconds = Number.isFinite(video.duration) ? video.duration : 0;
      const width = video.videoWidth > 0 ? video.videoWidth : 0;
      const height = video.videoHeight > 0 ? video.videoHeight : 0;
      URL.revokeObjectURL(url);
      resolve({ width, height, durationSeconds });
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer el video. Probá con otro formato o exportación."));
    };
    video.src = url;
  });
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
    return { ok: true, meta: { width: dims.width, height: dims.height } };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "No se pudo validar el archivo.",
    };
  }
}