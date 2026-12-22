import type { Response } from "supertest";

export type IntegrationDraftField = {
  id: string;
  key: string;
  label: string;
  placeholder: string | null;
  description: string | null;
  type: string;
  required: boolean;
  enabled: boolean;
  position: number;
  validationConfig: Record<string, unknown> | null;
  options: { label: string; value: string; position: number; enabled: boolean }[];
};

export type IntegrationDraftMeta = {
  title: string;
  description: string;
  submitButtonText: string;
  successMessage: string;
  errorMessage: string;
  consentLabel: string | null;
  consentRequired: boolean;
  consentHelperText: string | null;
  requiredFieldsHint: string;
  fields: IntegrationDraftField[];
};

export function draftFromResponse(body: { draft: IntegrationDraftMeta }): IntegrationDraftMeta {
  return body.draft;
}

export function buildPublishPayload(
  draft: IntegrationDraftMeta,
  splitVisual: Record<string, unknown>,
  deletedFieldIds: string[] = [],
) {
  return {
    title: draft.title,
    description: draft.description,
    submitButtonText: draft.submitButtonText,
    successMessage: draft.successMessage,
    errorMessage: draft.errorMessage,
    consentLabel: draft.consentLabel,
    consentRequired: draft.consentRequired,
    consentHelperText: draft.consentHelperText,
    requiredFieldsHint: draft.requiredFieldsHint,
    splitVisual,
    deletedFieldIds,
    fields: draft.fields.map((field, index) => ({
      id: field.id,
      key: field.key,
      label: field.label,
      placeholder: field.placeholder,
      description: field.description,
      type: field.type,
      required: field.required,
      enabled: field.enabled,
      position: index,
      validationConfig: field.validationConfig ?? {},
      options: field.options,
    })),
  };
}

export function publicFormSplitVisual(res: Response) {
  return (
    res.body as {
      publication: {
        version: number;
        splitVisual: {
          enabled?: boolean;
          mode?: string;
          image?: { src: string };
          video?: { src: string };
          poster?: { src: string };
        };
      };
    }
  ).publication.splitVisual;
}

export function draftSplitVisual(res: Response) {
  return (
    res.body as {
      draft: {
        splitVisual: {
          enabled?: boolean;
          mode?: string;
          image?: { src: string };
          video?: { src: string };
          poster?: { src: string };
        };
      };
    }
  ).draft.splitVisual;
}