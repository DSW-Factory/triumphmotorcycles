import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/catalog";
import { buildLeadPayload } from "@/lib/lead/payload";
import { normalizeLead, type LeadValues } from "@/lib/lead/validation";

const baseValues: LeadValues = {
  firstName: "Ana",
  lastName: "García",
  phone: "11 5555-1234",
  email: "ana@example.com",
  modelId: "speed-400",
  dealerId: "triumph-cordoba",
  message: "Consulta de prueba",
};

describe("buildLeadPayload", () => {
  it("incluye IDs estables y nombres del catálogo", () => {
    const payload = buildLeadPayload({
      values: normalizeLead(baseValues),
      privacyConsent: true,
      privacyTextVersion: "v1",
      source: catalog,
    });
    expect(payload.model).toMatchObject({ id: "speed-400", name: "Speed 400" });
    expect(payload.dealer).toMatchObject({ id: "triumph-cordoba", name: "Córdoba" });
    expect(payload.catalogVersion).toBe(catalog.version);
    expect(payload.privacyConsent).toBe(true);
  });

  it("rechaza modelos o concesionarios inactivos", () => {
    const inactiveModel = {
      ...catalog,
      models: catalog.models.map((model) =>
        model.id === "speed-400" ? { ...model, active: false } : model,
      ),
    };
    expect(() =>
      buildLeadPayload({
        values: normalizeLead(baseValues),
        privacyConsent: false,
        privacyTextVersion: null,
        source: inactiveModel,
      }),
    ).toThrow(/Modelo/);
  });
});