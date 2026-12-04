import { parsePhoneNumberFromString } from "libphonenumber-js";
import { z } from "zod";

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}'’\-\s]{0,99}$/u;

function trimRequired(value: string): string {
  return value.trim();
}

export const leadFormSchema = z.object({
  firstName: z
    .string()
    .transform(trimRequired)
    .pipe(
      z
        .string()
        .min(1, "Ingresá tu nombre.")
        .max(100, "El nombre no puede superar 100 caracteres.")
        .regex(NAME_PATTERN, "Usá un nombre válido (se admite Unicode)."),
    ),
  lastName: z
    .string()
    .transform(trimRequired)
    .pipe(
      z
        .string()
        .min(1, "Ingresá tu apellido.")
        .max(100, "El apellido no puede superar 100 caracteres.")
        .regex(NAME_PATTERN, "Usá un apellido válido (se admite Unicode)."),
    ),
  phone: z
    .string()
    .transform(trimRequired)
    .pipe(
      z
        .string()
        .min(1, "Ingresá un teléfono.")
        .superRefine((value, ctx) => {
          const parsed = parsePhoneNumberFromString(value, "AR");
          if (!parsed || !parsed.isValid()) {
            ctx.addIssue({
              code: "custom",
              message:
                "Ingresá un teléfono válido (Argentina por defecto; se admite internacional).",
            });
          }
        }),
    ),
  email: z
    .string()
    .transform(trimRequired)
    .pipe(
      z
        .string()
        .min(1, "Ingresá un correo.")
        .email("Ingresá un correo con formato válido."),
    ),
  modelId: z.string().min(1, "Seleccioná un modelo."),
  dealerId: z.string().min(1, "Seleccioná un concesionario."),
  message: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().max(2000, "El mensaje no puede superar 2000 caracteres."))
    .optional()
    .or(z.literal("")),
  privacyAccepted: z.literal(true, {
    error: "Debés aceptar el aviso de privacidad para continuar.",
  }),
  idempotencyKey: z.string().uuid().optional(),
});

export type LeadFormInput = z.input<typeof leadFormSchema>;
export type LeadFormValues = z.output<typeof leadFormSchema>;

export type FieldErrors = Partial<
  Record<keyof LeadFormInput | "form", string>
>;

export function validateLeadForm(
  input: unknown,
  options: { activeModelIds: string[]; activeDealerIds: string[] },
):
  | { success: true; data: LeadFormValues }
  | { success: false; fieldErrors: FieldErrors } {
  const parsed = leadFormSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = (issue.path[0] as keyof LeadFormInput | undefined) ?? "form";
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { success: false, fieldErrors };
  }

  const fieldErrors: FieldErrors = {};
  if (!options.activeModelIds.includes(parsed.data.modelId)) {
    fieldErrors.modelId =
      "El modelo seleccionado no está disponible. Elegí otro de la lista.";
  }
  if (!options.activeDealerIds.includes(parsed.data.dealerId)) {
    fieldErrors.dealerId =
      "El concesionario seleccionado no está disponible. Elegí otro de la lista.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  return { success: true, data: parsed.data };
}
