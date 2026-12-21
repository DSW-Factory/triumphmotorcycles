import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { Writable } from "node:stream";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { Response } from "express";
import { FormMediaService, PUBLIC_FORM_MEDIA_CORP } from "../src/form/form-media.service";

class MockMediaResponse extends Writable {
  headers: Record<string, string | number> = {};
  statusCode = 200;

  setHeader(name: string, value: string | number) {
    this.headers[name.toLowerCase()] = value;
    return this;
  }

  status(code: number) {
    this.statusCode = code;
    return this;
  }

  _write(_chunk: unknown, _encoding: BufferEncoding, callback: (error?: Error | null) => void) {
    callback();
  }
}

describe("FormMediaService.streamFile", () => {
  let mediaDir: string;
  let previousMediaDir: string | undefined;

  beforeEach(() => {
    previousMediaDir = process.env.FORM_MEDIA_DIR;
    mediaDir = mkdtempSync(join(tmpdir(), "form-media-stream-"));
    process.env.FORM_MEDIA_DIR = mediaDir;
    writeFileSync(join(mediaDir, "sample.webp"), Buffer.from("RIFF----WEBP"));
  });

  afterEach(() => {
    if (previousMediaDir === undefined) {
      delete process.env.FORM_MEDIA_DIR;
    } else {
      process.env.FORM_MEDIA_DIR = previousMediaDir;
    }
  });

  it("expone Cross-Origin-Resource-Policy cross-origin para consumo desde Vercel", async () => {
    const service = new FormMediaService();
    const res = new MockMediaResponse() as unknown as Response;
    service.streamFile("sample.webp", res);
    await once(res, "finish");
    const headers = (res as unknown as MockMediaResponse).headers;
    expect(headers["cross-origin-resource-policy"]).toBe(PUBLIC_FORM_MEDIA_CORP);
    expect(headers["content-type"]).toBe("image/webp");
    expect(headers["accept-ranges"]).toBe("bytes");
  });

  it("responde 206 a solicitudes Range de video", async () => {
    writeFileSync(join(mediaDir, "clip.mp4"), Buffer.alloc(100, 1));
    const service = new FormMediaService();
    const res = new MockMediaResponse() as unknown as Response;
    service.streamFile("clip.mp4", res, { headers: { range: "bytes=0-9" } });
    await once(res, "finish");
    const mock = res as unknown as MockMediaResponse;
    expect(mock.statusCode).toBe(206);
    expect(mock.headers["content-range"]).toBe("bytes 0-9/100");
    expect(mock.headers["cross-origin-resource-policy"]).toBe(PUBLIC_FORM_MEDIA_CORP);
  });
});