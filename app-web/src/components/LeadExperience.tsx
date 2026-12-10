"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FORM_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import type { CatalogDealer, CatalogModel } from "@/lib/catalog";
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
import { HeroShowroom } from "./HeroShowroom";
import { LeadForm, type FieldRefs, type SubmitStatus } from "./LeadForm";
import { ModelGrid } from "./ModelGrid";

type LeadExperienceProps = {
  models: CatalogModel[];
  dealers: CatalogDealer[];
};

/** Orden en que se ofrece el foco después de elegir un modelo desde la portada o una tarjeta. */
const FOCUS_AFTER_MODEL_PICK: LeadField[] = [
  "firstName",
  "lastName",
  "phone",
  "email",
  "dealerId",
  "message",
];

export function LeadExperience({ models, dealers }: LeadExperienceProps) {
  const [values, setValues] = useState<LeadValues>(EMPTY_LEAD);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<SubmitStatus>({ state: "idle" });
  const [announcement, setAnnouncement] = useState("");

  const inFlight = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);
  const fieldRefs: FieldRefs = useRef({});
  const summaryRef = useRef<HTMLDivElement>(null);
  const submitErrorRef = useRef<HTMLDivElement>(null);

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

  function scrollToForm(next: LeadValues) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sectionRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });

    const firstEmpty = FOCUS_AFTER_MODEL_PICK.find((field) => next[field].trim() === "");
    fieldRefs.current[firstEmpty ?? "submit"]?.focus({ preventScroll: true });
  }

  function handleModelPick(modelId: string) {
    const next = { ...values, modelId };
    updateValues(next);

    const model = models.find((item) => item.id === modelId);
    if (model) {
      setAnnouncement(campaign.models.selectionAnnouncement(model.name));
    }

    scrollToForm(next);
  }

  function handleHeroConsult() {
    scrollToForm(values);
  }

  async function handleSubmit() {
    if (inFlight.current) {
      return;
    }

    const validation = validateLead(values, options);
    if (hasErrors(validation)) {
      flushSync(() => {
        setAttempted(true);
        setErrors(validation);
        setStatus({ state: "idle" });
      });
      summaryRef.current?.focus();
      return;
    }

    setAttempted(true);
    setErrors({});
    inFlight.current = true;
    setStatus({ state: "submitting" });
    try {
      const result = await submitLead(normalizeLead(values));
      flushSync(() => {
        setStatus({ state: "failed", message: result.message });
      });
      submitErrorRef.current?.focus();
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <>
      <HeroShowroom
        models={models}
        selectedModelId={values.modelId}
        onConsult={handleHeroConsult}
      />
      <ModelGrid
        models={models}
        selectedModelId={values.modelId}
        onSelect={handleModelPick}
      />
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
        onFieldChange={handleFieldChange}
        onSubmit={handleSubmit}
      />
      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}
