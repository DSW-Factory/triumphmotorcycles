import { describe, expect, it } from "vitest";
import { extractFormMediaPublicPaths } from "../src/form/form-media.service";

describe("extractFormMediaPublicPaths", () => {
  it("detecta rutas de medios en split_visual", () => {
    const paths = extractFormMediaPublicPaths({
      enabled: true,
      mode: "video",
      video: { src: "/api/public/form-media/abc.mp4" },
      poster: { src: "/api/public/form-media/poster.webp" },
    });
    expect(paths).toEqual([
      "/api/public/form-media/abc.mp4",
      "/api/public/form-media/poster.webp",
    ]);
  });

  it("no duplica rutas", () => {
    const paths = extractFormMediaPublicPaths({
      video: { src: "/api/public/form-media/x.mp4" },
      poster: { src: "/api/public/form-media/x.mp4" },
    });
    expect(paths).toEqual(["/api/public/form-media/x.mp4"]);
  });
});