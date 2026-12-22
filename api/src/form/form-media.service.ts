import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import type { Request, Response } from "express";
import { ApiError } from "../common/errors";
import { readImageDimensions } from "./form-media-image";
import {
  FORM_SPLIT_MEDIA,
  validateDecodedImageDimensions,
} from "./form-media-rules";

const IMAGE_TYPES = new Set<string>(FORM_SPLIT_MEDIA.image.mimeTypes);
const VIDEO_TYPES = new Set<string>(FORM_SPLIT_MEDIA.video.mimeTypes);
const MAX_IMAGE_BYTES = FORM_SPLIT_MEDIA.image.maxBytes;
const MAX_VIDEO_BYTES = FORM_SPLIT_MEDIA.video.maxBytes;

const PUBLIC_MEDIA_PREFIX = "/api/public/form-media/";

/** Permite `<img>` / `<video>` desde el frontend Vercel (origen distinto al de la API). Helmet usa `same-origin` por defecto. */
export const PUBLIC_FORM_MEDIA_CORP = "cross-origin";

function setPublicFormMediaHeaders(res: Response) {
  res.setHeader("Cross-Origin-Resource-Policy", PUBLIC_FORM_MEDIA_CORP);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("Accept-Ranges", "bytes");
}

export function extractFormMediaPublicPaths(value: unknown): string[] {
  const text = JSON.stringify(value ?? {});
  const matches = text.match(/\/api\/public\/form-media\/[a-zA-Z0-9._-]+/g) ?? [];
  return [...new Set(matches)];
}

export function filenameFromPublicPath(publicPath: string): string | null {
  if (!publicPath.startsWith(PUBLIC_MEDIA_PREFIX)) {
    return null;
  }
  const filename = publicPath.slice(PUBLIC_MEDIA_PREFIX.length);
  return /^[a-zA-Z0-9._-]+$/.test(filename) ? filename : null;
}

export type UploadedFormMedia = {
  /** Ruta pública servida por la API (`/api/public/form-media/...`). */
  publicPath: string;
  kind: "image" | "video";
  width: number;
  height: number;
  alt: string;
};

@Injectable()
export class FormMediaService {
  private readonly mediaDir: string;

  constructor() {
    const configured = process.env.FORM_MEDIA_DIR?.trim();
    this.mediaDir = configured ? resolve(configured) : resolve(process.cwd(), "data", "form-media");
    if (!existsSync(this.mediaDir)) {
      mkdirSync(this.mediaDir, { recursive: true });
    }
  }

  assertUpload(file: Express.Multer.File): UploadedFormMedia {
    if (!file) {
      throw new ApiError(400, "FILE_REQUIRED", "No se recibió ningún archivo.");
    }
    if (IMAGE_TYPES.has(file.mimetype)) {
      if (file.size > MAX_IMAGE_BYTES) {
        throw new ApiError(400, "FILE_TOO_LARGE", "La imagen supera el tamaño permitido (5 MB).");
      }
      const dimensions = readImageDimensions(file.buffer);
      if (!dimensions) {
        throw new ApiError(400, "FILE_DECODE_FAILED", "No se pudo leer la imagen.");
      }
      const dimensionError = validateDecodedImageDimensions(dimensions.width, dimensions.height);
      if (dimensionError) {
        throw new ApiError(400, "FILE_DIMENSIONS_INVALID", dimensionError);
      }
      const ext = extname(file.originalname).toLowerCase() || ".webp";
      const name = `${randomUUID()}${ext}`;
      const dest = join(this.mediaDir, name);
      writeFileSync(dest, file.buffer);
      return {
        publicPath: `/api/public/form-media/${name}`,
        kind: "image",
        width: dimensions.width,
        height: dimensions.height,
        alt: "",
      };
    }
    if (VIDEO_TYPES.has(file.mimetype)) {
      if (file.size > MAX_VIDEO_BYTES) {
        throw new ApiError(400, "FILE_TOO_LARGE", "El video supera el tamaño permitido (40 MB).");
      }
      const ext = extname(file.originalname).toLowerCase() || ".mp4";
      const name = `${randomUUID()}${ext}`;
      const dest = join(this.mediaDir, name);
      writeFileSync(dest, file.buffer);
      return {
        publicPath: `/api/public/form-media/${name}`,
        kind: "video",
        width: FORM_SPLIT_MEDIA.recommendedWidth,
        height: FORM_SPLIT_MEDIA.recommendedHeight,
        alt: "",
      };
    }
    throw new ApiError(
      400,
      "FILE_TYPE_INVALID",
      "Formato no permitido. Usá JPEG, PNG, WebP, MP4 o WebM.",
    );
  }

  streamFile(filename: string, res: Response, req?: Pick<Request, "headers">) {
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      throw new ApiError(400, "INVALID_FILENAME", "Nombre de archivo inválido.");
    }
    const full = join(this.mediaDir, filename);
    if (!existsSync(full)) {
      throw new ApiError(404, "FILE_NOT_FOUND", "Archivo no encontrado.");
    }
    const ext = extname(filename).toLowerCase();
    const type =
      ext === ".mp4" ? "video/mp4" : ext === ".webm" ? "video/webm" : "application/octet-stream";
    if (ext === ".jpg" || ext === ".jpeg") {
      res.setHeader("Content-Type", "image/jpeg");
    } else if (ext === ".png") {
      res.setHeader("Content-Type", "image/png");
    } else if (ext === ".webp") {
      res.setHeader("Content-Type", "image/webp");
    } else {
      res.setHeader("Content-Type", type);
    }
    setPublicFormMediaHeaders(res);

    const { size: fileSize } = statSync(full);
    const rangeHeader = req?.headers?.range;
    if (typeof rangeHeader === "string") {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        res.status(416).setHeader("Content-Range", `bytes */${fileSize}`).end();
        return;
      }
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Number.parseInt(match[2], 10) : fileSize - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
        res.status(416).setHeader("Content-Range", `bytes */${fileSize}`).end();
        return;
      }
      const safeEnd = Math.min(end, fileSize - 1);
      const chunkSize = safeEnd - start + 1;
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${safeEnd}/${fileSize}`);
      res.setHeader("Content-Length", String(chunkSize));
      createReadStream(full, { start, end: safeEnd }).pipe(res);
      return;
    }

    res.setHeader("Content-Length", String(fileSize));
    createReadStream(full).pipe(res);
  }

  deleteByPublicPath(publicPath: string): boolean {
    const filename = filenameFromPublicPath(publicPath);
    if (!filename) {
      return false;
    }
    const full = join(this.mediaDir, filename);
    if (!existsSync(full)) {
      return false;
    }
    unlinkSync(full);
    return true;
  }
}