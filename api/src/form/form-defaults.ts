import { FormFieldType } from "@prisma/client";

export const DEFAULT_DRAFT_META = {
  title: "Tu próxima Triumph empieza acá.",
  description:
    "Completá tus datos, elegí tu modelo y seleccioná tu concesionario. Nos pondremos en contacto con vos.",
  submitButtonText: "Enviar consulta",
  successMessage: "Recibimos tu consulta.",
  errorMessage: "No pudimos enviar tu consulta.",
  consentLabel:
    "Leí y acepto la política de privacidad y el tratamiento de mis datos para esta consulta.",
  consentRequired: false,
  consentHelperText:
    "Enlaces a política de privacidad y textos legales pendientes de aprobación por Triumph Argentina.",
  requiredFieldsHint: "Los campos marcados con * son obligatorios.",
} as const;

export type DefaultFieldOption = {
  label: string;
  value: string;
  position: number;
  enabled: boolean;
};

export type DefaultFieldSpec = {
  key: string;
  label: string;
  placeholder?: string;
  type: FormFieldType;
  required: boolean;
  position: number;
  enabled?: boolean;
  validationConfig?: object;
  options?: DefaultFieldOption[];
};

export function buildDefaultFieldSpecs(options?: {
  modelOptions?: DefaultFieldOption[];
  dealerOptions?: DefaultFieldOption[];
}): DefaultFieldSpec[] {
  const modelOptions = options?.modelOptions ?? [];
  const dealerOptions = options?.dealerOptions ?? [];

  return [
    {
      key: "firstName",
      label: "Nombre",
      type: FormFieldType.TEXT,
      required: true,
      position: 0,
      validationConfig: { maxLength: 100 },
    },
    {
      key: "lastName",
      label: "Apellido",
      type: FormFieldType.TEXT,
      required: true,
      position: 1,
      validationConfig: { maxLength: 100 },
    },
    { key: "phone", label: "Teléfono", type: FormFieldType.PHONE, required: true, position: 2 },
    { key: "email", label: "Correo electrónico", type: FormFieldType.EMAIL, required: true, position: 3 },
    {
      key: "modelId",
      label: "Modelo de interés",
      placeholder: "Seleccioná un modelo",
      type: FormFieldType.SELECT,
      required: true,
      position: 4,
      options: modelOptions,
    },
    {
      key: "dealerId",
      label: "Concesionario",
      placeholder: "Seleccioná un concesionario",
      type: FormFieldType.SELECT,
      required: true,
      position: 5,
      options: dealerOptions,
    },
    {
      key: "message",
      label: "Mensaje",
      placeholder: "Contanos en qué podemos ayudarte.",
      type: FormFieldType.TEXTAREA,
      required: false,
      position: 6,
      validationConfig: { maxLength: 2000 },
    },
  ];
}