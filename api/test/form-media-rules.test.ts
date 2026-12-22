import { describe, expect, it } from "vitest";
import { validateDecodedImageDimensions } from "../src/form/form-media-rules";

describe("form-media-rules", () => {
  it("acepta cualquier dimensión positiva", () => {
    expect(validateDecodedImageDimensions(800, 1120)).toBeNull();
    expect(validateDecodedImageDimensions(640, 480)).toBeNull();
    expect(validateDecodedImageDimensions(1920, 1080)).toBeNull();
    expect(validateDecodedImageDimensions(731, 1024)).toBeNull();
  });

  it("rechaza dimensiones inválidas", () => {
    expect(validateDecodedImageDimensions(0, 1120)).toMatch(/dimensiones/);
    expect(validateDecodedImageDimensions(-1, 100)).toMatch(/dimensiones/);
  });
});