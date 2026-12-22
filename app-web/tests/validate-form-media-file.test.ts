import { describe, expect, it } from "vitest";

describe("validate-form-media-file", () => {
  it("exporta validación solo por ranura imagen o video", async () => {
    const mod = await import("@/lib/form/validate-form-media-file");
    expect(mod.validateFormMediaFile).toBeTypeOf("function");
  });
});