import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/catalog";
import {
  EMPTY_LEAD,
  MESSAGE_MAX_LENGTH,
  normalizeLead,
  validateLead,
  type LeadValues,
} from "@/lib/lead/validation";

const options = {
  modelIds: catalog.models.map((model) => model.id),
  dealerIds: catalog.dealers.map((dealer) => dealer.id),
};

const valid: LeadValues = {
  firstName: "María José",
  lastName: "O'Connor-Peña",
  phone: "+54 9 11 5555-1234",
  email: "maria.jose@example.com",
  modelId: "speed-400",
  dealerId: "triumph-cordoba",
  message: "",
};

describe("validateLead", () => {
  it("acepta un formulario completo con mensaje vacío", () => {
    expect(validateLead(valid, options)).toEqual({});
  });

  it("exige los seis primeros campos y deja el mensaje opcional", () => {
    const errors = validateLead(EMPTY_LEAD, options);
    expect(Object.keys(errors).sort()).toEqual(
      ["dealerId", "email", "firstName", "lastName", "modelId", "phone"].sort(),
    );
    expect(errors.message).toBeUndefined();
  });

  it("no da por válido un formulario sin modelo ni concesionario preseleccionado", () => {
    expect(EMPTY_LEAD.modelId).toBe("");
    expect(EMPTY_LEAD.dealerId).toBe("");
  });

  it("rechaza campos que solo tienen espacios", () => {
    const errors = validateLead({ ...valid, firstName: "   ", lastName: "\t" }, options);
    expect(errors.firstName).toBeDefined();
    expect(errors.lastName).toBeDefined();
  });

  it.each([
    ["Ñandú", "Gómez Pérez"],
    ["José", "D’Alessandro"],
    ["Ana-Lía", "de la Fuente"],
    ["Zoë", "Müller"],
    ["Jr.", "St. John"],
  ])("acepta nombres y apellidos con tildes, apóstrofes y compuestos: %s %s", (firstName, lastName) => {
    expect(validateLead({ ...valid, firstName, lastName }, options)).toEqual({});
  });

  it.each(["1234", "Ana<script>", "@ana", "-Ana"])("rechaza nombres inválidos: %s", (firstName) => {
    expect(validateLead({ ...valid, firstName }, options).firstName).toBeDefined();
  });

  it.each([
    "11 5555-1234",
    "+54 9 11 5555-1234",
    "(0351) 455-1234",
    "011 4555 1234",
    "3415551234",
    "+1 (415) 555-0100",
  ])("acepta formatos telefónicos habituales: %s", (phone) => {
    expect(validateLead({ ...valid, phone }, options).phone).toBeUndefined();
  });

  it.each(["123", "abc", "11 5555 abcd", "54+11 5555 1234", "1234567890123456"])(
    "rechaza teléfonos inválidos: %s",
    (phone) => {
      expect(validateLead({ ...valid, phone }, options).phone).toBeDefined();
    },
  );

  it.each(["ana", "ana@", "ana@dominio", "ana @dominio.com", "@dominio.com"])(
    "rechaza mails inválidos: %s",
    (email) => {
      expect(validateLead({ ...valid, email }, options).email).toBeDefined();
    },
  );

  it("acepta un mail con espacios alrededor", () => {
    expect(validateLead({ ...valid, email: "  ana@dominio.com.ar " }, options).email).toBeUndefined();
  });

  it("rechaza modelos y concesionarios que no están en el catálogo", () => {
    const errors = validateLead(
      { ...valid, modelId: "bonneville-inventada", dealerId: "triumph-salta" },
      options,
    );
    expect(errors.modelId).toBeDefined();
    expect(errors.dealerId).toBeDefined();
  });

  it(`limita el mensaje a ${MESSAGE_MAX_LENGTH} caracteres`, () => {
    expect(validateLead({ ...valid, message: "a".repeat(MESSAGE_MAX_LENGTH) }, options)).toEqual({});
    expect(
      validateLead({ ...valid, message: "a".repeat(MESSAGE_MAX_LENGTH + 1) }, options).message,
    ).toBeDefined();
  });

  it("normaliza espacios externos sin alterar el contenido", () => {
    expect(normalizeLead({ ...valid, firstName: "  María José ", message: " Hola " })).toMatchObject({
      firstName: "María José",
      message: "Hola",
    });
  });
});
