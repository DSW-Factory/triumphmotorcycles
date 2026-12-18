import { describe, expect, it } from "vitest";
import {
  compactSplitVisual,
  resolveSplitVisualPreviewSrc,
  type FormSplitVisualConfig,
} from "@/lib/form/split-visual";

describe("compactSplitVisual", () => {
  it("elimina video/póster cuando el modo es imagen", () => {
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
});

describe("resolveSplitVisualPreviewSrc", () => {
  it("prioriza la URL local pendiente sobre la guardada", () => {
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
    expect(preview).toBe("blob:http://localhost/tmp");
  });
});