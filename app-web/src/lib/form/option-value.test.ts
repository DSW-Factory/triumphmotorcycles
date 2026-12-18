import { describe, expect, it } from "vitest";
import { slugifyOptionValue, uniqueOptionValue } from "./option-value";

describe("option-value", () => {
  it("genera slug desde etiqueta", () => {
    expect(slugifyOptionValue("Triumph Buenos Aires")).toBe("triumph_buenos_aires");
  });

  it("evita colisiones de value", () => {
    const existing = ["triumph_buenos_aires", "triumph_buenos_aires_2"];
    expect(uniqueOptionValue("Triumph Buenos Aires", existing)).toBe("triumph_buenos_aires_3");
  });
});