import { describe, expect, it } from "vitest";
import { resolveInitialModelId } from "@/lib/lead/initialModel";

describe("resolveInitialModelId", () => {
  it("acepta un modelo activo del catálogo", () => {
    expect(resolveInitialModelId("speed-400")).toBe("speed-400");
  });

  it("ignora valores vacíos o inexistentes", () => {
    expect(resolveInitialModelId(undefined)).toBe("");
    expect(resolveInitialModelId("  ")).toBe("");
    expect(resolveInitialModelId("bonneville-inventada")).toBe("");
  });
});