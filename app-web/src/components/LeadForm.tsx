import type { FormEvent, ReactNode, RefObject } from "react";
import { FormSplitVisual } from "@/components/FormSplitVisual";
import { LeadSplitFormIntro } from "@/components/LeadSplitFormIntro";
import { formBackgroundCssVars } from "@/config/formBackground";
import { formSplitVisual } from "@/config/formSplitVisual";
import { splitVisualActive, type FormSplitVisualConfig } from "@/lib/form/split-visual";
import { campaign } from "@/content/campaign";
import type { CatalogDealer, CatalogModel } from "@/lib/catalog";
import {
  LEAD_FIELDS,
  MESSAGE_MAX_LENGTH,
  type LeadErrors,
  type LeadField,
  type LeadValues,
} from "@/lib/lead/validation";
import styles from "./LeadForm.module.css";

export type SubmitStatus =
  | { state: "idle" }
  | { state: "submitting" }
  | { state: "failed"; message: string };

export type FieldRefs = RefObject<Partial<Record<LeadField | "submit", HTMLElement | null>>>;

type LeadFormProps = {
  sectionId: string;
  sectionRef: RefObject<HTMLElement | null>;
  models: CatalogModel[];
  dealers: CatalogDealer[];
  values: LeadValues;
  errors: LeadErrors;
  status: SubmitStatus;
  fieldRefs: FieldRefs;
  summaryRef: RefObject<HTMLDivElement | null>;
  submitErrorRef: RefObject<HTMLDivElement | null>;
  privacyRef: RefObject<HTMLInputElement | null>;
  privacyConsent: boolean;
  privacyError?: string;
  onPrivacyChange: (checked: boolean) => void;
  onFieldChange: (field: LeadField, value: string) => void;
  onSubmit: () => void;
};

const fieldId = (field: LeadField) => `lead-${field}`;
const errorId = (field: LeadField) => `lead-${field}-error`;

const TEXT_INPUTS: Record<
  "firstName" | "lastName" | "phone" | "email",
  { type: "text" | "tel" | "email"; autoComplete: string; inputMode?: "tel" | "email" }
> = {
  firstName: { type: "text", autoComplete: "given-name" },
  lastName: { type: "text", autoComplete: "family-name" },
  phone: { type: "tel", autoComplete: "tel", inputMode: "tel" },
  email: { type: "email", autoComplete: "email", inputMode: "email" },
};

export function LeadForm({
  sectionId,
  sectionRef,
  models,
  dealers,
  values,
  errors,
  status,
  fieldRefs,
  summaryRef,
  submitErrorRef,
  privacyRef,
  privacyConsent,
  privacyError,
  onPrivacyChange,
  onFieldChange,
  onSubmit,
}: LeadFormProps) {
  const content = campaign.form;
  const privacy = content.privacy;
  const submitting = status.state === "submitting";
  const errorFields = LEAD_FIELDS.filter((field) => errors[field]);
  const splitConfig: FormSplitVisualConfig = {
    enabled: formSplitVisual.enabled,
    mode: "video",
    video: { ...formSplitVisual.video },
    poster: { ...formSplitVisual.poster },
  };
  const split = splitVisualActive(splitConfig);
  const bgStyle = split ? undefined : formBackgroundCssVars();

  function register(field: LeadField | "submit") {
    return (element: HTMLElement | null) => {
      fieldRefs.current[field] = element;
    };
  }

  function describedBy(field: LeadField, extra?: string) {
    const ids = [errors[field] ? errorId(field) : null, extra].filter(Boolean);
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  function renderTextInput(field: keyof typeof TEXT_INPUTS) {
    const config = TEXT_INPUTS[field];
    return (
      <Field field={field} label={content.labels[field]} required error={errors[field]}>
        <input
          ref={register(field)}
          id={fieldId(field)}
          name={field}
          className={styles.control}
          type={config.type}
          inputMode={config.inputMode}
          autoComplete={config.autoComplete}
          required
          aria-required="true"
          aria-invalid={errors[field] ? true : undefined}
          aria-describedby={describedBy(field)}
          value={values[field]}
          onChange={(event) => onFieldChange(field, event.target.value)}
        />
      </Field>
    );
  }

  function renderSelect(
    field: "modelId" | "dealerId",
    options: { id: string; label: string }[],
    placeholder: string,
  ) {
    return (
      <Field field={field} label={content.labels[field]} required error={errors[field]}>
        <select
          ref={register(field)}
          id={fieldId(field)}
          name={field}
          className={`${styles.control} ${styles.select}`}
          required
          aria-required="true"
          aria-invalid={errors[field] ? true : undefined}
          aria-describedby={describedBy(field)}
          value={values[field]}
          onChange={(event) => onFieldChange(field, event.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
    );
  }

  const selectedModelName = models.find((model) => model.id === values.modelId)?.name ?? "";

  const formColumn = (
    <div className={styles.formColumn}>
      <div className={styles.shell}>
        <div className={styles.inner}>
          <div className={styles.panel}>
            {split ? (
              <LeadSplitFormIntro
                titleLines={content.titleLines}
                description={content.description}
                reviewNotice={content.reviewNotice}
                requiredHint={content.requiredHint}
              />
            ) : (
              <header className={styles.intro}>
                <h1 id="form-title" className={styles.title}>
                  {content.title}
                </h1>
                <p className={styles.description}>{content.description}</p>
              </header>
            )}

            <form
              className={styles.form}
              noValidate
              aria-busy={submitting}
              onSubmit={handleSubmit}
            >
              {errorFields.length > 0 ? (
                <div
                  ref={summaryRef}
                  className={`${styles.summary} ${styles.fullWidth}`}
                  tabIndex={-1}
                  role="group"
                  aria-labelledby="lead-summary-title"
                >
                  <p id="lead-summary-title" className={styles.summaryTitle}>
                    {content.errorSummaryTitle}
                  </p>
                  <ul className={styles.summaryList}>
                    {errorFields.map((field) => (
                      <li key={field}>
                        <a
                          href={`#${fieldId(field)}`}
                          onClick={(event) => {
                            event.preventDefault();
                            fieldRefs.current[field]?.focus();
                          }}
                        >
                          {content.labels[field]}: {errors[field]}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {!split ? (
                <p className={`${styles.requiredHint} ${styles.fullWidth}`}>{content.requiredHint}</p>
              ) : null}

              {renderTextInput("firstName")}
              {renderTextInput("lastName")}
              {renderTextInput("phone")}
              {renderTextInput("email")}
              {renderSelect(
                "modelId",
                models.map((model) => ({ id: model.id, label: model.name })),
                content.modelPlaceholder,
              )}
              {renderSelect(
                "dealerId",
                dealers.map((dealer) => ({ id: dealer.id, label: dealer.name })),
                content.dealerPlaceholder,
              )}

              <Field
                field="message"
                label={content.labels.message}
                optionalSuffix={content.optionalSuffix}
                error={errors.message}
                fullWidth
              >
                <textarea
                  ref={register("message")}
                  id={fieldId("message")}
                  name="message"
                  className={`${styles.control} ${styles.textarea}`}
                  rows={split ? 2 : 3}
                  maxLength={MESSAGE_MAX_LENGTH}
                  placeholder={content.messagePlaceholder}
                  aria-invalid={errors.message ? true : undefined}
                  aria-describedby={describedBy("message", "lead-message-count")}
                  value={values.message}
                  onChange={(event) => onFieldChange("message", event.target.value)}
                />
                <p id="lead-message-count" className={styles.counter}>
                  {values.message.length} / {MESSAGE_MAX_LENGTH}
                </p>
              </Field>

              {status.state === "failed" ? (
                <div
                  ref={submitErrorRef}
                  className={`${styles.submitError} ${styles.fullWidth}`}
                  role="alert"
                  tabIndex={-1}
                >
                  <p className={styles.submitErrorTitle}>{content.submitErrorTitle}</p>
                  <p>{status.message}</p>
                  <p>{content.submitErrorKeepData}</p>
                </div>
              ) : null}

              <div
                className={`${styles.privacy} ${styles.fullWidth} ${privacyError ? styles.privacyInvalid : ""}`}
              >
                <label className={styles.privacyLabel}>
                  <input
                    ref={privacyRef}
                    type="checkbox"
                    className={styles.privacyInput}
                    name="privacyConsent"
                    checked={privacyConsent}
                    onChange={(event) => onPrivacyChange(event.target.checked)}
                    aria-invalid={privacyError ? true : undefined}
                    aria-describedby={
                      privacyError
                        ? "lead-privacy-error"
                        : privacy.linksPending
                          ? "lead-privacy-links-pending"
                          : undefined
                    }
                    required={privacy.requireConsent}
                  />
                  <span>{privacy.consentLabel}</span>
                </label>
                {privacy.links.length > 0 ? (
                  <ul className={styles.privacyLinks}>
                    {privacy.links.map((link) => (
                      <li key={link.href}>
                        <a href={link.href}>{link.label}</a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p id="lead-privacy-links-pending" className={styles.privacyPending}>
                    {privacy.linksPending}
                  </p>
                )}
                {privacyError ? (
                  <p id="lead-privacy-error" className={styles.error}>
                    {privacyError}
                  </p>
                ) : null}
              </div>

              <button
                ref={register("submit")}
                type="submit"
                className={`${styles.submit} ${styles.fullWidth}`}
                aria-disabled={submitting ? true : undefined}
              >
                {submitting ? content.submitting : content.submit}
              </button>
              <p className="visually-hidden" role="status" aria-live="polite">
                {submitting ? content.submitting : ""}
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id={sectionId}
      className={`${styles.section}${split ? ` ${styles.splitLayout}` : ""}`}
      style={bgStyle}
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

type FieldProps = {
  field: LeadField;
  label: string;
  required?: boolean;
  optionalSuffix?: string;
  error?: string;
  fullWidth?: boolean;
  children: ReactNode;
};

function Field({
  field,
  label,
  required,
  optionalSuffix,
  error,
  fullWidth,
  children,
}: FieldProps) {
  return (
    <div
      className={`${styles.field} ${fullWidth ? styles.fullWidth : ""} ${error ? styles.fieldInvalid : ""}`}
    >
      <label className={styles.label} htmlFor={fieldId(field)}>
        {label}
        {required ? (
          <span className={styles.required} aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
        {optionalSuffix ? <span className={styles.optional}> {optionalSuffix}</span> : null}
      </label>
      {children}
      {error ? (
        <p id={errorId(field)} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}