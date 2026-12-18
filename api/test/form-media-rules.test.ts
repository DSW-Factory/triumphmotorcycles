import { describe, expect, it } from "vitest";
import {
  aspectRatioMatches,
  validateImageDimensions,
} from "../src/form/form-media-rules";

describe("form-media-rules", () => {
  it("acepta proporción 800×1120", () => {
    expect(aspectRatioMatches(800, 1120)).toBe(true);
    expect(validateImageDimensions(800, 1120)).toBeNull();
  });

  it("acepta póster de campaña 731×1024", () => {
    expect(aspectRatioMatches(731, 1024)).toBe(true);
  });

  it("rechaza dimensiones por debajo del mínimo", () => {
    expect(validateImageDimensions(640, 896)).toMatch(/al menos/);
  });
});