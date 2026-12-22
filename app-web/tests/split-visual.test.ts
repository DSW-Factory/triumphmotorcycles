import { describe, expect, it } from "vitest";
import {
  applyUploadedFormMedia,
  compactSplitVisual,
  isPersistableFormMediaSrc,
  reconcileSplitVisualForSave,
  resolveSplitVisualPreviewSrc,
  type FormSplitVisualConfig,
} from "@/lib/form/split-visual";

describe("compactSplitVisual", () => {
  it("elimina video cuando el modo es imagen", () => {
    const input: FormSplitVisualConfig = {
      enabled: true,
      mode: "image",
      image: { src: "/api/public/form-media/new.webp", width: 1, height: 1, alt: "n" },
      video: { src: "/api/public/form-media/old.mp4", width: 1, height: 1 },
      poster: { src: "/api/public/form-media/old-poster.webp", width: 1, height: 1, alt: "" },
    };
    expect(compactSplitVisual(input)).toEqual({
      enabled: true,
      mode: "image",
      image: input.image,
    });
  });

  it("no incluye póster al compactar modo video", () => {
    const input: FormSplitVisualConfig = {
      enabled: true,
      mode: "video",
      video: { src: "/api/public/form-media/v.mp4", width: 1, height: 1 },
      poster: { src: "/api/public/form-media/p.webp", width: 1, height: 1, alt: "" },
    };
    expect(compactSplitVisual(input)).toEqual({
      enabled: true,
      mode: "video",
      video: input.video,
    });
  });
});

describe("resolveSplitVisualPreviewSrc", () => {
  it("prioriza la referencia persistida sobre el blob local", () => {
    const config: FormSplitVisualConfig = {
      enabled: true,
      mode: "image",
      image: { src: "/api/public/form-media/stored.webp", width: 1, height: 1, alt: "" },
    };
    const preview = resolveSplitVisualPreviewSrc(
      "image",
      "image",
      config,
      "blob:http://localhost/tmp",
    );
    expect(preview).toContain("/api/public/form-media/stored.webp");
  });
});

describe("reconcileSplitVisualForSave", () => {
  const persistedImage: FormSplitVisualConfig = {
    enabled: true,
    mode: "image",
    image: {
      src: "/api/public/form-media/saved.webp",
      width: 800,
      height: 1120,
      alt: "",
    },
  };

  it("conserva multimedia persistida si el borrador local cambió de pestaña sin subir archivo", () => {
    const localDraft: FormSplitVisualConfig = {
      enabled: true,
      mode: "video",
      video: undefined,
    };
    expect(reconcileSplitVisualForSave(localDraft, persistedImage)).toEqual(
      compactSplitVisual(persistedImage),
    );
  });

  it("conserva multimedia si el panel se desactivó solo en pantalla", () => {
    const localDraft: FormSplitVisualConfig = { enabled: false, mode: "none" };
    expect(reconcileSplitVisualForSave(localDraft, persistedImage)).toEqual(
      compactSplitVisual(persistedImage),
    );
  });

  it("usa el borrador local cuando trae una referencia persistida nueva", () => {
    const localDraft: FormSplitVisualConfig = {
      enabled: true,
      mode: "image",
      image: {
        src: "/api/public/form-media/other.webp",
        width: 800,
        height: 1120,
        alt: "n",
      },
    };
    expect(reconcileSplitVisualForSave(localDraft, persistedImage)).toEqual(
      compactSplitVisual(localDraft),
    );
  });
});

describe("applyUploadedFormMedia", () => {
  it("graba la ruta pública en modo imagen", () => {
    const result = applyUploadedFormMedia(
      { enabled: true, mode: "image", image: undefined },
      "image",
      {
        publicPath: "/api/public/form-media/new.webp",
        kind: "image",
        width: 800,
        height: 1120,
      },
    );
    expect(result.image?.src).toBe("/api/public/form-media/new.webp");
    expect(isPersistableFormMediaSrc(result.image?.src)).toBe(true);
  });
});