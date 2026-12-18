export type PublicFormFieldType =
  | "TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "TEXTAREA"
  | "SELECT"
  | "RADIO"
  | "CHECKBOX"
  | "DATE";

export type PublicFormField = {
  key: string;
  label: string;
  placeholder: string | null;
  description: string | null;
  type: PublicFormFieldType;
  required: boolean;
  position: number;
  validationConfig: Record<string, unknown> | null;
  options: { label: string; value: string }[];
};

import type { FormSplitVisualConfig } from "./split-visual";

export type PublicFormConfig = {
  id: string;
  version: number;
  title: string;
  description: string;
  submitButtonText: string;
  successMessage: string;
  errorMessage: string;
  consentLabel: string | null;
  consentRequired: boolean;
  consentHelperText: string | null;
  requiredFieldsHint: string;
  splitVisual?: FormSplitVisualConfig | null;
  fields: PublicFormField[];
};