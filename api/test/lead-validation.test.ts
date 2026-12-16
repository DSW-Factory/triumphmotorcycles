import { describe, expect, it } from "vitest";
import { FormFieldType } from "@prisma/client";
import { LeadValidationService } from "../src/leads/lead-validation.service";

const service = new LeadValidationService();

const baseFields = [
  {
    id: "1",
    publicationId: "p",
    key: "firstName",
    label: "Nombre",
    placeholder: null,
    description: null,
    type: FormFieldType.TEXT,
    required: true,
    enabled: true,
    position: 0,
    validationConfig: { maxLength: 100 },
    options: [],
  },
  {
    id: "2",
    publicationId: "p",
    key: "email",
    label: "Correo",
    placeholder: null,
    description: null,
    type: FormFieldType.EMAIL,
    required: true,
    enabled: true,
    position: 1,
    validationConfig: null,
    options: [],
  },
] as const;

describe("LeadValidationService", () => {
  it("rechaza campos extra", () => {
    const result = service.validateSubmission(
      [...baseFields],
      { firstName: "Ana", email: "ana@test.com", extra: "x" },
      false,
      false,
    );
    expect(result.ok).toBe(false);
  });

  it("acepta envío válido mínimo", () => {
    const result = service.validateSubmission(
      [...baseFields],
      { firstName: "Ana", email: "ana@test.com" },
      false,
      false,
    );
    expect(result.ok).toBe(true);
  });
});