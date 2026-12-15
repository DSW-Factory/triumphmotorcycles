/**
 * Reglas provisionales (pendientes de aprobación):
 * - Nombre, Apellido, Teléfono, Mail, Modelo y Concesionario obligatorios.
 * - Mensaje opcional, hasta MESSAGE_MAX_LENGTH caracteres.
 * Se usan en el navegador y quedarán disponibles para el servidor cuando
 * exista recepción real.
 */

export const LEAD_FIELDS = [
  "firstName",
  "lastName",
  "phone",
  "email",
  "modelId",
  "dealerId",
  "message",
] as const;

export type LeadField = (typeof LEAD_FIELDS)[number];

export type LeadValues = Record<LeadField, string>;

export type LeadErrors = Partial<Record<LeadField, string>>;

export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;
export const MESSAGE_MAX_LENGTH = 2000;
export const PHONE_MIN_DIGITS = 8;
export const PHONE_MAX_DIGITS = 15;

export const EMPTY_LEAD: LeadValues = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  modelId: "",
  dealerId: "",
  message: "",
};

/** Letras de cualquier alfabeto (incluye tildes y ñ), espacios, apóstrofes, guiones y puntos. */
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} '’.\-]*$/u;
/** Dígitos con separadores habituales; "+" solo al inicio. Sin máscara de formato. */
const PHONE_PATTERN = /^\+?[0-9 ()\-./]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

function validateName(value: string, label: "nombre" | "apellido"): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "") {
    return `Ingresá tu ${label}.`;
  }
  if (trimmed.length > NAME_MAX_LENGTH) {
    return `El ${label} no puede superar ${NAME_MAX_LENGTH} caracteres.`;
  }
  if (!NAME_PATTERN.test(trimmed)) {
    return `Revisá el ${label}: usá letras, espacios, apóstrofes o guiones.`;
  }
  return undefined;
}

function validatePhone(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "") {
    return "Ingresá tu teléfono.";
  }
  const digits = trimmed.replace(/\D/g, "").length;
  if (
    !PHONE_PATTERN.test(trimmed) ||
    digits < PHONE_MIN_DIGITS ||
    digits > PHONE_MAX_DIGITS
  ) {
    return "Ingresá un teléfono válido, con código de área. Ejemplo: 11 5555-1234.";
  }
  return undefined;
}

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "") {
    return "Ingresá tu correo electrónico.";
  }
  if (trimmed.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(trimmed)) {
    return "Ingresá un correo electrónico válido. Ejemplo: nombre@dominio.com.";
  }
  return undefined;
}

function validateChoice(
  value: string,
  allowedIds: readonly string[],
  messages: { empty: string; invalid: string },
): string | undefined {
  if (value === "") {
    return messages.empty;
  }
  if (!allowedIds.includes(value)) {
    return messages.invalid;
  }
  return undefined;
}

function validateMessage(value: string): string | undefined {
  if (value.trim().length > MESSAGE_MAX_LENGTH) {
    return `El mensaje no puede superar ${MESSAGE_MAX_LENGTH} caracteres.`;
  }
  return undefined;
}

export type LeadValidationOptions = {
  modelIds: readonly string[];
  dealerIds: readonly string[];
};

export function validateLead(
  values: LeadValues,
  options: LeadValidationOptions,
): LeadErrors {
  const candidates: LeadErrors = {
    firstName: validateName(values.firstName, "nombre"),
    lastName: validateName(values.lastName, "apellido"),
    phone: validatePhone(values.phone),
    email: validateEmail(values.email),
    modelId: validateChoice(values.modelId, options.modelIds, {
      empty: "Seleccioná un modelo.",
      invalid: "El modelo elegido no está disponible. Seleccioná otro.",
    }),
    dealerId: validateChoice(values.dealerId, options.dealerIds, {
      empty: "Seleccioná un concesionario.",
      invalid: "El concesionario elegido no está disponible. Seleccioná otro.",
    }),
    message: validateMessage(values.message),
  };

  const errors: LeadErrors = {};
  for (const field of LEAD_FIELDS) {
    const message = candidates[field];
    if (message) {
      errors[field] = message;
    }
  }
  return errors;
}

export function hasErrors(errors: LeadErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function normalizeLead(values: LeadValues): LeadValues {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phone: values.phone.trim(),
    email: values.email.trim(),
    modelId: values.modelId,
    dealerId: values.dealerId,
    message: values.message.trim(),
  };
}
