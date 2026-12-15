"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FORM_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import type { CatalogDealer, CatalogModel } from "@/lib/catalog";
import { buildLeadPayload } from "@/lib/lead/payload";
import { submitLead } from "@/lib/lead/submit";
import {
  EMPTY_LEAD,
  hasErrors,
  normalizeLead,
  validateLead,
  type LeadErrors,
  type LeadField,
  type LeadValues,
} from "@/lib/lead/validation";
import { LeadForm, type FieldRefs, type SubmitStatus } from "./LeadForm";

type LeadExperienceProps = {
  models: CatalogModel[];
  dealers: CatalogDealer[];
  initialModelId?: string;
};

export function LeadExperience({
  models,
  dealers,
  initialModelId = "",
}: LeadExperienceProps) {
  const [values, setValues] = useState<LeadValues>(() =>
    initialModelId ? { ...EMPTY_LEAD, modelId: initialModelId } : EMPTY_LEAD,
  );
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | undefined>();
  const [errors, setErrors] = useState<LeadErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<SubmitStatus>({ state: "idle" });

  const inFlight = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);
  const fieldRefs: FieldRefs = useRef({});
  const summaryRef = useRef<HTMLDivElement>(null);
  const submitErrorRef = useRef<HTMLDivElement>(null);
  const privacyRef = useRef<HTMLInputElement>(null);

  const options = useMemo(
    () => ({
      modelIds: models.map((model) => model.id),
      dealerIds: dealers.map((dealer) => dealer.id),
    }),
    [models, dealers],
  );

  function updateValues(next: LeadValues) {
    setValues(next);
    if (attempted) {
      setErrors(validateLead(next, options));
    }
  }

  function handleFieldChange(field: LeadField, value: string) {
    updateValues({ ...values, [field]: value });
  }

  function validatePrivacy(): string | undefined {
    if (!campaign.form.privacy.requireConsent) {
      return undefined;
    }
    if (!privacyConsent) {
      return campaign.form.privacy.consentError;
    }
    return undefined;
  }

  async function handleSubmit() {
    if (inFlight.current) {
      return;
    }

    const validation = validateLead(values, options);
    const nextPrivacyError = validatePrivacy();

    if (hasErrors(validation) || nextPrivacyError) {
      flushSync(() => {
        setAttempted(true);
        setErrors(validation);
        setPrivacyError(nextPrivacyError);
        setStatus({ state: "idle" });
      });
      if (hasErrors(validation)) {
        summaryRef.current?.focus();
      } else {
        privacyRef.current?.focus();
      }
      return;
    }

    setAttempted(true);
    setErrors({});
    setPrivacyError(undefined);
    inFlight.current = true;
    setStatus({ state: "submitting" });

    const normalized = normalizeLead(values);
    try {
      buildLeadPayload({
        values: normalized,
        privacyConsent,
        privacyTextVersion: campaign.form.privacy.version,
      });
    } catch {
      flushSync(() => {
        setStatus({
          state: "failed",
          message:
            "El modelo o concesionario seleccionado ya no está disponible. Actualizá tu selección.",
        });
      });
      submitErrorRef.current?.focus();
      inFlight.current = false;
      return;
    }

    try {
      const result = await submitLead({
        values: normalized,
        privacyConsent,
        privacyTextVersion: campaign.form.privacy.version,
      });
      flushSync(() => {
        setStatus({ state: "failed", message: result.message });
      });
      submitErrorRef.current?.focus();
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <LeadForm
      sectionId={FORM_SECTION_ID}
      sectionRef={sectionRef}
      models={models}
      dealers={dealers}
      values={values}
      errors={attempted ? errors : {}}
      status={status}
      fieldRefs={fieldRefs}
      summaryRef={summaryRef}
      submitErrorRef={submitErrorRef}
      privacyRef={privacyRef}
      privacyConsent={privacyConsent}
      privacyError={attempted ? privacyError : undefined}
      onPrivacyChange={(checked) => {
        setPrivacyConsent(checked);
        if (attempted) {
          setPrivacyError(validatePrivacy());
        }
      }}
      onFieldChange={handleFieldChange}
      onSubmit={handleSubmit}
    />
  );
}