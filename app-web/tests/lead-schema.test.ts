import { describe, expect, it } from "vitest";
import {
  getActiveDealerIds,
  getActiveModelIds,
} from "@/lib/catalog/repository";
import { validateLeadForm } from "@/lib/lead/schema";

const catalogOptions = {
  activeModelIds: getActiveModelIds(),
  activeDealerIds: getActiveDealerIds(),
};

const validBase = {
  firstName: "María José",
  lastName: "O'Connor",
  phone: "+54 11 5555 1234",
  email: "maria.jose@example.com",
  modelId: "speed-400",
  dealerId: "triumph-buenos-aires",
  message: "Quiero asesoramiento.",
  privacyAccepted: true as const,
};

describe("validateLeadForm", () => {
  it("acepta nombres Unicode y teléfono AR", () => {
    const result = validateLeadForm(validBase, catalogOptions);
    expect(result.success).toBe(true);
  });

  it("rechaza modelo inactivo o desconocido", () => {
    const result = validateLeadForm(
      { ...validBase, modelId: "bonnie-inventada" },
      catalogOptions,
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors.modelId).toBeTruthy();
    }
  });

  it("limita el mensaje a 2000 caracteres", () => {
    const result = validateLeadForm(
      { ...validBase, message: "x".repeat(2001) },
      catalogOptions,
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors.message).toBeTruthy();
    }
  });

  it("exige aceptación de privacidad", () => {
    const result = validateLeadForm(
      { ...validBase, privacyAccepted: false },
      catalogOptions,
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors.privacyAccepted).toBeTruthy();
    }
  });
});
