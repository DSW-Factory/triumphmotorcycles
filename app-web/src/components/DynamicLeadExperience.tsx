"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { FORM_SECTION_ID } from "@/config/site";
import type { PublicFormConfig, PublicFormField } from "@/lib/form/types";
import { validateDynamicForm } from "@/lib/form/dynamic-validation";
import { submitDynamicLead } from "@/lib/lead/submit-dynamic";
import { FormSplitVisual } from "@/components/FormSplitVisual";
import { LeadSplitFormIntro } from "@/components/LeadSplitFormIntro";
import { campaign } from "@/content/campaign";
import { formSplitVisual } from "@/config/formSplitVisual";
import { splitVisualActive, type FormSplitVisualConfig } from "@/lib/form/split-visual";
import styles from "./LeadForm.module.css";

type DynamicLeadExperienceProps = {
  form: PublicFormConfig;
  initialModelId?: string;
};

function emptyValues(fields: PublicFormField[]): Record<string, string> {
  return Object.fromEntries(fields.map((f) => [f.key, ""]));
}

export function DynamicLeadExperience({ form, initialModelId = "" }: DynamicLeadExperienceProps) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => {
    const base = emptyValues(form.fields);
    if (initialModelId && form.fields.some((f) => f.key === "modelId")) {
      base.modelId = initialModelId;
    }
    return base;
  });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "failed">("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const sectionRef = useRef<HTMLElement>(null);
  const inFlight = useRef(false);

  const orderedFields = useMemo(
    () => [...form.fields].sort((a, b) => a.position - b.position),
    [form.fields],
  );

  async function handleSubmit() {
    if (inFlight.current) return;
    const nextErrors = validateDynamicForm(
      orderedFields,
      values,
      consent,
      form.consentRequired,
    );
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    inFlight.current = true;
    setStatus("submitting");
    setErrors({});
    const result = await submitDynamicLead({
      values,
      consentAccepted: consent,
      source: "landing",
    });

    if (result.ok) {
      router.push("/gracias");
      return;
    }

    flushSync(() => {
      setStatus("failed");
      setStatusMessage(result.message);
      if (result.errors) setErrors(result.errors);
    });
    inFlight.current = false;
    setStatus("idle");
  }

  const splitConfig: FormSplitVisualConfig | null =
    form.splitVisual ??
    (formSplitVisual.enabled
      ? {
          enabled: true,
          mode: "video",
          video: { ...formSplitVisual.video },
          poster: { ...formSplitVisual.poster },
        }
      : null);
  const split = splitVisualActive(splitConfig);

  const selectedModelName = useMemo(() => {
    const modelField = orderedFields.find((field) => field.key === "modelId");
    if (!modelField || modelField.type !== "SELECT") return "";
    const modelId = values.modelId ?? "";
    if (!modelId) return "";
    return modelField.options.find((option) => option.value === modelId)?.label ?? "";
  }, [orderedFields, values.modelId]);

  const formColumn = (
    <div className={styles.formColumn}>
      <div className={styles.shell}>
        <div className={styles.inner}>
          <div className={styles.panel}>
            {split ? (
              <LeadSplitFormIntro
                titleLines={campaign.form.titleLines}
                description={form.description}
                reviewNotice={campaign.form.reviewNotice}
                requiredHint={form.requiredFieldsHint}
              />
            ) : (
              <header className={styles.intro}>
                <h1 id="form-title" className={styles.title}>
                  {form.title}
                </h1>
                <p className={styles.description}>{form.description}</p>
              </header>
            )}

            <form
              className={styles.form}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void handleSubmit();
              }}
            >
              {!split ? (
                <p className={`${styles.requiredHint} ${styles.fullWidth}`}>{form.requiredFieldsHint}</p>
              ) : null}

              {orderedFields.map((field) => (
                <FieldBlock
                  key={field.key}
                  field={field}
                  value={values[field.key] ?? ""}
                  error={errors[field.key]}
                  compact={split}
                  onChange={(next) => setValues((prev) => ({ ...prev, [field.key]: next }))}
                />
              ))}

              {form.consentLabel ? (
                <div className={`${styles.privacy} ${styles.fullWidth} ${errors._consent ? styles.privacyInvalid : ""}`}>
                  <label className={styles.privacyLabel}>
                    <input
                      type="checkbox"
                      className={styles.privacyInput}
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      required={form.consentRequired}
                    />
                    <span>{form.consentLabel}</span>
                  </label>
                  {form.consentHelperText ? (
                    <p className={styles.privacyPending}>{form.consentHelperText}</p>
                  ) : null}
                  {errors._consent ? <p className={styles.error}>{errors._consent}</p> : null}
                </div>
              ) : null}

              {status === "failed" ? (
                <div className={`${styles.submitError} ${styles.fullWidth}`} role="alert">
                  <p className={styles.submitErrorTitle}>{form.errorMessage}</p>
                  <p>{statusMessage}</p>
                </div>
              ) : null}

              <button type="submit" className={`${styles.submit} ${styles.fullWidth}`} disabled={status === "submitting"}>
                {status === "submitting" ? "Enviando…" : form.submitButtonText}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id={FORM_SECTION_ID}
      className={`${styles.section}${split ? ` ${styles.splitLayout}` : ""}`}
      aria-labelledby="form-title"
    >
      {split ? (
        <div className={styles.splitContainer}>
          <div className={styles.splitCluster}>
            <FormSplitVisual modelName={selectedModelName} config={splitConfig} />
            {formColumn}
          </div>
        </div>
      ) : (
        formColumn
      )}
    </section>
  );
}

function FieldBlock({
  field,
  value,
  error,
  compact,
  onChange,
}: {
  field: PublicFormField;
  value: string;
  error?: string;
  compact?: boolean;
  onChange: (value: string) => void;
}) {
  const id = `lead-${field.key}`;
  const maxLength =
    typeof field.validationConfig?.maxLength === "number"
      ? field.validationConfig.maxLength
      : undefined;

  return (
    <div
      className={`${styles.field} ${field.type === "TEXTAREA" ? styles.fullWidth : ""} ${error ? styles.fieldInvalid : ""}`}
    >
      <label className={styles.label} htmlFor={id}>
        {field.label}
        {field.required ? <span aria-hidden="true"> *</span> : null}
        {!field.required ? <span className={styles.optional}> (opcional)</span> : null}
      </label>

      {field.type === "TEXTAREA" ? (
        <textarea
          id={id}
          className={`${styles.control} ${styles.textarea}`}
          rows={compact ? 2 : 3}
          maxLength={maxLength}
          placeholder={field.placeholder ?? undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.type === "SELECT" ? (
        <select
          id={id}
          className={`${styles.control} ${styles.select}`}
          value={value}
          required={field.required}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{field.placeholder ?? "Seleccioná una opción"}</option>
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          className={styles.control}
          type={inputType(field.type)}
          value={value}
          placeholder={field.placeholder ?? undefined}
          maxLength={maxLength}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {error ? <p className={styles.error}>{error}</p> : null}
      {field.type === "TEXTAREA" && maxLength ? (
        <p className={styles.counter}>
          {value.length} / {maxLength}
        </p>
      ) : null}
    </div>
  );
}

function inputType(type: PublicFormField["type"]) {
  switch (type) {
    case "EMAIL":
      return "email";
    case "PHONE":
      return "tel";
    case "NUMBER":
      return "number";
    case "DATE":
      return "date";
    default:
      return "text";
  }
}