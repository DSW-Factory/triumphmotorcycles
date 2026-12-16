import { Injectable } from "@nestjs/common";
import { FormFieldType, FormPublicationField, FormPublicationFieldOption } from "@prisma/client";

export type PublicationField = FormPublicationField & {
  options: FormPublicationFieldOption[];
};

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} '’.\-]*$/u;
const PHONE_PATTERN = /^\+?[0-9 ()\-./]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

@Injectable()
export class LeadValidationService {
  validateSubmission(
    fields: PublicationField[],
    values: Record<string, unknown>,
    consentAccepted: boolean,
    consentRequired: boolean,
  ): { ok: true; normalized: Record<string, string> } | { ok: false; errors: Record<string, string> } {
    const errors: Record<string, string> = {};
    const allowedKeys = new Set(fields.map((f) => f.key));

    for (const key of Object.keys(values)) {
      if (!allowedKeys.has(key)) {
        return { ok: false, errors: { _form: "Se enviaron campos no permitidos." } };
      }
    }

    const normalized: Record<string, string> = {};

    for (const field of fields) {
      const raw = values[field.key];
      const asString =
        raw === undefined || raw === null
          ? ""
          : Array.isArray(raw)
            ? raw.map(String).join(",")
            : String(raw);

      if (field.required && asString.trim() === "" && field.type !== "CHECKBOX") {
        errors[field.key] = `Completá ${field.label.toLowerCase()}.`;
        continue;
      }

      if (asString.trim() === "" && !field.required) {
        normalized[field.key] = "";
        continue;
      }

      const config = (field.validationConfig ?? {}) as Record<string, number | boolean>;
      const error = this.validateByType(field, asString, config);
      if (error) {
        errors[field.key] = error;
        continue;
      }
      normalized[field.key] = asString.trim();
    }

    if (consentRequired && !consentAccepted) {
      errors._consent = "Necesitamos tu consentimiento para gestionar la consulta.";
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    return { ok: true, normalized };
  }

  private validateByType(
    field: PublicationField,
    value: string,
    config: Record<string, number | boolean>,
  ): string | undefined {
    const maxLength = typeof config.maxLength === "number" ? config.maxLength : undefined;

    switch (field.type) {
      case FormFieldType.TEXT:
        if (maxLength && value.length > maxLength) {
          return `${field.label} no puede superar ${maxLength} caracteres.`;
        }
        if (field.key === "firstName" || field.key === "lastName") {
          return this.validateName(value, field.key === "firstName" ? "nombre" : "apellido");
        }
        return undefined;
      case FormFieldType.EMAIL:
        if (value.length > 254 || !EMAIL_PATTERN.test(value)) {
          return "Ingresá un correo electrónico válido.";
        }
        return undefined;
      case FormFieldType.PHONE: {
        const digits = value.replace(/\D/g, "").length;
        if (!PHONE_PATTERN.test(value) || digits < 8 || digits > 15) {
          return "Ingresá un teléfono válido.";
        }
        return undefined;
      }
      case FormFieldType.TEXTAREA:
        if (maxLength && value.length > maxLength) {
          return `El mensaje no puede superar ${maxLength} caracteres.`;
        }
        return undefined;
      case FormFieldType.NUMBER:
        if (Number.isNaN(Number(value))) {
          return `${field.label} debe ser numérico.`;
        }
        return undefined;
      case FormFieldType.DATE:
        if (Number.isNaN(Date.parse(value))) {
          return `${field.label} debe ser una fecha válida.`;
        }
        return undefined;
      case FormFieldType.SELECT:
      case FormFieldType.RADIO: {
        const allowed = new Set(field.options.map((o) => o.value));
        if (!allowed.has(value)) {
          return `Seleccioná una opción válida para ${field.label}.`;
        }
        return undefined;
      }
      case FormFieldType.CHECKBOX:
        if (field.required && value !== "true" && value !== "on" && value !== "1") {
          return `Debés aceptar ${field.label}.`;
        }
        return undefined;
      default:
        return undefined;
    }
  }

  private validateName(value: string, label: "nombre" | "apellido"): string | undefined {
    const trimmed = value.trim();
    if (trimmed.length > 100) {
      return `El ${label} no puede superar 100 caracteres.`;
    }
    if (!NAME_PATTERN.test(trimmed)) {
      return `Revisá el ${label}: usá letras, espacios, apóstrofes o guiones.`;
    }
    return undefined;
  }
}