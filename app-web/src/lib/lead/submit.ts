import { withBasePath } from "@/config/site";
import { isLeadsErrorBody, LEADS_API_PATH } from "./contract";
import type { LeadValues } from "./validation";

export type LeadSubmission = {
  values: LeadValues;
  privacyConsent: boolean;
  privacyTextVersion: string | null;
};

export type SubmitResult = {
  ok: false;
  message: string;
};

const NETWORK_ERROR_MESSAGE =
  "No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.";
const UNEXPECTED_RESPONSE_MESSAGE =
  "El servidor respondió de una forma inesperada. Intentá nuevamente más tarde.";

/**
 * En esta etapa no existe un resultado exitoso: aunque el servidor respondiera
 * 2xx, no hay persistencia confirmada y no se redirige a la página de gracias.
 */
export async function submitLead(
  submission: LeadSubmission,
  fetchImpl: typeof fetch = fetch,
): Promise<SubmitResult> {
  let response: Response;
  try {
    response = await fetchImpl(withBasePath(LEADS_API_PATH), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submission),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      return { ok: false, message: NETWORK_ERROR_MESSAGE };
    }
    throw error;
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    if (isLeadsErrorBody(body)) {
      return { ok: false, message: body.message };
    }
  }
  return { ok: false, message: UNEXPECTED_RESPONSE_MESSAGE };
}