import { describe, expect, it } from "vitest";
import { resolveDealerLabel, resolveModelLabel } from "@/lib/leads/lead-option-labels";

describe("lead-option-labels", () => {
  it("resuelve nombre de modelo", () => {
    expect(resolveModelLabel("speed-400")).toBe("Speed 400");
    expect(resolveModelLabel("unknown-id")).toBe("No disponible");
  });

  it("prefiere etiqueta publicada del concesionario", () => {
    expect(
      resolveDealerLabel("triumph-martinez", [{ label: "Martínez (publicado)", value: "triumph-martinez" }]),
    ).toBe("Martínez (publicado)");
  });
});