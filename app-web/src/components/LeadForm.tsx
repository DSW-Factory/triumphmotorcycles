"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { CatalogDealer, CatalogModel } from "@/lib/catalog/types";
import type { FieldErrors } from "@/lib/lead/schema";
import { withBasePath, ROUTES } from "@/lib/paths";
import styles from "./LeadForm.module.css";

type LeadFormProps = {
  models: CatalogModel[];
  dealers: CatalogDealer[];
  selectedModelId: string;
  onModelChange: (modelId: string) => void;
  demoMode: boolean;
};

type FormState = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  dealerId: string;
  message: string;
  privacyAccepted: boolean;
};

const INITIAL: FormState = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  dealerId: "",
  message: "",
  privacyAccepted: false,
};

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "00000000-0000-4000-8000-000000000000";
}

export function LeadForm({
  models,
  dealers,
  selectedModelId,
  onModelChange,
  demoMode,
}: LeadFormProps) {
  const formId = useId();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(createIdempotencyKey);

  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      summaryRef.current?.focus();
    }
  }, [errors]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});

    const payload = {
      ...values,
      modelId: selectedModelId,
      privacyAccepted: values.privacyAccepted ? true : false,
      idempotencyKey,
    };

    try {
      const response = await fetch(withBasePath(ROUTES.apiLeads), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      const body = (await response.json()) as {
        ok?: boolean;
        fieldErrors?: FieldErrors;
        message?: string;
        reference?: string;
      };

      if (!response.ok || !body.ok) {
        setErrors(
          body.fieldErrors ?? {
            form:
              body.message ??
              "No se pudo enviar la consulta. Los datos se conservan en pantalla para reintentar.",
          },
        );
        return;
      }

      const thanks = new URL(withBasePath(ROUTES.gracias), window.location.origin);
      if (body.reference) {
        thanks.searchParams.set("ref", body.reference);
      }
      window.location.assign(thanks.toString());
    } catch {
      setErrors({
        form: "Error de red al enviar. Tus datos siguen en el formulario; podés reintentar.",
      });
    } finally {
      // Conservar la misma idempotency key en reintentos del mismo intento lógico.
      setSubmitting(false);
    }
  }

  const errorEntries = Object.entries(errors).filter(([, message]) => message);

  return (
    <section
      id="consulta"
      className={styles.section}
      aria-labelledby="form-heading"
    >
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>DAMOS EL PRIMER PASO</p>
          <h2 id="form-heading" className={styles.title}>
            HABLEMOS DE TU PRÓXIMA TRIUMPH.
          </h2>
          <p className={styles.lead}>
            Dejanos tus datos, elegí tu modelo y el concesionario de tu
            preferencia.
          </p>
          <p className={styles.disclaimer}>
            {demoMode
              ? "Esta demostración permite probar el recorrido. No contacta concesionarios ni registra consultas reales."
              : "El envío productivo requiere almacenamiento configurado (etapa B/C). Hasta entonces, el servidor responde con un error explícito y no redirige a agradecimiento."}
          </p>
        </div>

        <div className={styles.card}>
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {errorEntries.length > 0 ? (
              <div
                ref={summaryRef}
                className={styles.summary}
                role="alert"
                tabIndex={-1}
                aria-live="assertive"
              >
                Revisá los campos marcados.{" "}
                {errors.form ? errors.form : null}
              </div>
            ) : null}

            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-firstName`}>
                  Nombre *
                </label>
                <input
                  id={`${formId}-firstName`}
                  className={`${styles.input} ${errors.firstName ? styles.inputInvalid : ""}`}
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  required
                  value={values.firstName}
                  aria-invalid={Boolean(errors.firstName)}
                  aria-describedby={
                    errors.firstName ? `${formId}-firstName-error` : undefined
                  }
                  onChange={(event) =>
                    updateField("firstName", event.target.value)
                  }
                />
                {errors.firstName ? (
                  <p
                    id={`${formId}-firstName-error`}
                    className={styles.error}
                  >
                    {errors.firstName}
                  </p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-lastName`}>
                  Apellido *
                </label>
                <input
                  id={`${formId}-lastName`}
                  className={`${styles.input} ${errors.lastName ? styles.inputInvalid : ""}`}
                  name="lastName"
                  type="text"
                  autoComplete="family-name"
                  required
                  value={values.lastName}
                  aria-invalid={Boolean(errors.lastName)}
                  aria-describedby={
                    errors.lastName ? `${formId}-lastName-error` : undefined
                  }
                  onChange={(event) =>
                    updateField("lastName", event.target.value)
                  }
                />
                {errors.lastName ? (
                  <p id={`${formId}-lastName-error`} className={styles.error}>
                    {errors.lastName}
                  </p>
                ) : null}
              </div>
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-phone`}>
                  Teléfono *
                </label>
                <input
                  id={`${formId}-phone`}
                  className={`${styles.input} ${errors.phone ? styles.inputInvalid : ""}`}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  value={values.phone}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={
                    errors.phone ? `${formId}-phone-error` : undefined
                  }
                  onChange={(event) => updateField("phone", event.target.value)}
                />
                {errors.phone ? (
                  <p id={`${formId}-phone-error`} className={styles.error}>
                    {errors.phone}
                  </p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-email`}>
                  Mail *
                </label>
                <input
                  id={`${formId}-email`}
                  className={`${styles.input} ${errors.email ? styles.inputInvalid : ""}`}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={values.email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? `${formId}-email-error` : undefined
                  }
                  onChange={(event) => updateField("email", event.target.value)}
                />
                {errors.email ? (
                  <p id={`${formId}-email-error`} className={styles.error}>
                    {errors.email}
                  </p>
                ) : null}
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor={`${formId}-model`}>
                Modelo de interés *
              </label>
              <select
                id={`${formId}-model`}
                className={`${styles.select} ${errors.modelId ? styles.selectInvalid : ""}`}
                name="modelId"
                required
                value={selectedModelId}
                aria-invalid={Boolean(errors.modelId)}
                aria-describedby={
                  errors.modelId ? `${formId}-model-error` : undefined
                }
                onChange={(event) => onModelChange(event.target.value)}
              >
                <option value="">Seleccioná un modelo</option>
                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
              {errors.modelId ? (
                <p id={`${formId}-model-error`} className={styles.error}>
                  {errors.modelId}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor={`${formId}-dealer`}>
                Elegir concesionario *
              </label>
              <select
                id={`${formId}-dealer`}
                className={`${styles.select} ${errors.dealerId ? styles.selectInvalid : ""}`}
                name="dealerId"
                required
                value={values.dealerId}
                aria-invalid={Boolean(errors.dealerId)}
                aria-describedby={
                  errors.dealerId ? `${formId}-dealer-error` : undefined
                }
                onChange={(event) =>
                  updateField("dealerId", event.target.value)
                }
              >
                <option value="">Seleccioná un concesionario</option>
                {dealers.map((dealer) => (
                  <option key={dealer.id} value={dealer.id}>
                    {dealer.name}
                  </option>
                ))}
              </select>
              {errors.dealerId ? (
                <p id={`${formId}-dealer-error`} className={styles.error}>
                  {errors.dealerId}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor={`${formId}-message`}>
                Mensaje (opcional)
              </label>
              <textarea
                id={`${formId}-message`}
                className={`${styles.textarea} ${errors.message ? styles.textareaInvalid : ""}`}
                name="message"
                maxLength={2000}
                placeholder="Contanos en qué podemos ayudarte."
                value={values.message}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={
                  errors.message ? `${formId}-message-error` : undefined
                }
                onChange={(event) =>
                  updateField("message", event.target.value)
                }
              />
              {errors.message ? (
                <p id={`${formId}-message-error`} className={styles.error}>
                  {errors.message}
                </p>
              ) : null}
            </div>

            <div className={styles.checkboxRow}>
              <input
                id={`${formId}-privacy`}
                className={styles.checkbox}
                type="checkbox"
                checked={values.privacyAccepted}
                aria-invalid={Boolean(errors.privacyAccepted)}
                aria-describedby={
                  errors.privacyAccepted
                    ? `${formId}-privacy-error`
                    : `${formId}-privacy-note`
                }
                onChange={(event) =>
                  updateField("privacyAccepted", event.target.checked)
                }
              />
              <label
                className={styles.checkboxLabel}
                htmlFor={`${formId}-privacy`}
              >
                Acepto el aviso de privacidad para la gestión de esta consulta.
                <span id={`${formId}-privacy-note`} className={styles.legalNote}>
                  Texto legal pendiente de aprobación. Este checkbox no
                  constituye por sí solo cumplimiento normativo.
                </span>
              </label>
            </div>
            {errors.privacyAccepted ? (
              <p id={`${formId}-privacy-error`} className={styles.error}>
                {errors.privacyAccepted}
              </p>
            ) : null}

            <button className={styles.submit} type="submit" disabled={submitting}>
              {submitting ? "ENVIANDO…" : "ENVIAR CONSULTA →"}
            </button>

            <p className={styles.footnote}>
              {demoMode
                ? "Modo demo activo: no se guardan ni reenvían datos personales."
                : "Sin almacenamiento configurado el servidor rechaza el envío y no redirige a /gracias."}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
