const FIELD_TYPE_LABELS = {
  TEXT: "Texto corto",
  EMAIL: "Correo electrónico",
  PHONE: "Teléfono",
  NUMBER: "Número",
  TEXTAREA: "Texto largo",
  SELECT: "Lista desplegable",
  RADIO: "Selección única",
  CHECKBOX: "Selección múltiple",
  DATE: "Fecha",
} as const;

export type LabeledFieldType = keyof typeof FIELD_TYPE_LABELS;

export function fieldTypeLabel(type: string): string {
  if (type in FIELD_TYPE_LABELS) {
    return FIELD_TYPE_LABELS[type as LabeledFieldType];
  }
  return type;
}

export const FIELD_TYPES_ORDERED = Object.keys(FIELD_TYPE_LABELS) as LabeledFieldType[];