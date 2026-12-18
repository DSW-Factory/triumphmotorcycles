import { describe, expect, it } from "vitest";
import { FIELD_TYPES_ORDERED, fieldTypeLabel } from "@/lib/form/field-type-labels";

describe("field-type-labels", () => {
  it("traduce tipos conocidos sin cambiar claves", () => {
    expect(fieldTypeLabel("TEXT")).toBe("Texto corto");
    expect(fieldTypeLabel("CHECKBOX")).toBe("Selección múltiple");
    expect(FIELD_TYPES_ORDERED).toContain("EMAIL");
  });

  it("devuelve el tipo crudo si no está mapeado", () => {
    expect(fieldTypeLabel("UNKNOWN")).toBe("UNKNOWN");
  });
});