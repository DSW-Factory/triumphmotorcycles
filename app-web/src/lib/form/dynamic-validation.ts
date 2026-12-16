import type { PublicFormField } from "./types";

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} '’.\-]*$/u;
const PHONE_PATTERN = /^\+?[0-9 ()\-./]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function validateDynamicForm(
  fields: PublicFormField[],
  values: Record<string, string>,
  consentAccepted: boolean,
  consentRequired: boolean,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const value = (values[field.key] ?? "").trim();
    if (field.required && value === "" && field.type !== "CHECKBOX") {
      errors[field.key] = `Completá ${field.label.toLowerCase()}.`;
      continue;
    }
    if (!value && !field.required) continue;

    const maxLength =
      typeof field.validationConfig?.maxLength === "number"
        ? field.validationConfig.maxLength
        : undefined;

    if (field.key === "firstName" || field.key === "lastName") {
      if (value.length > 100 || !NAME_PATTERN.test(value)) {
        errors[field.key] = `Revisá el ${field.key === "firstName" ? "nombre" : "apellido"}.`;
      }
      continue;
    }
    if (field.type === "EMAIL" && (!EMAIL_PATTERN.test(value) || value.length > 254)) {
      errors[field.key] = "Ingresá un correo electrónico válido.";
      continue;
    }
    if (field.type === "PHONE") {
      const digits = value.replace(/\D/g, "").length;
      if (!PHONE_PATTERN.test(value) || digits < 8 || digits > 15) {
        errors[field.key] = "Ingresá un teléfono válido.";
      }
      continue;
    }
    if (field.type === "TEXTAREA" && maxLength && value.length > maxLength) {
      errors[field.key] = `El mensaje no puede superar ${maxLength} caracteres.`;
      continue;
    }
    if ((field.type === "SELECT" || field.type === "RADIO") && !field.options.some((o) => o.value === value)) {
      errors[field.key] = `Seleccioná una opción válida.`;
    }
  }

  if (consentRequired && !consentAccepted) {
    errors._consent = "Necesitamos tu consentimiento para gestionar la consulta.";
  }

  return errors;
}