import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import type { Response } from "express";
import { ApiError } from "../common/errors";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 40 * 1024 * 1024;

const PUBLIC_MEDIA_PREFIX = "/api/public/form-media/";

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
      const ext = extname(file.originalname).toLowerCase() || ".webp";
      const name = `${randomUUID()}${ext}`;
      const dest = join(this.mediaDir, name);
      writeFileSync(dest, file.buffer);
      return {
        publicPath: `/api/public/form-media/${name}`,
        kind: "image",
        width: 800,
        height: 1120,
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
        width: 800,
        height: 1120,
        alt: "",
      };
    }
    throw new ApiError(
      400,
      "FILE_TYPE_INVALID",
      "Formato no permitido. Usá JPEG, PNG, WebP, MP4 o WebM.",
    );
  }

  streamFile(filename: string, res: Response) {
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
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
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