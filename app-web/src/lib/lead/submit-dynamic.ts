import { withBasePath } from "@/config/site";
import { isLeadsErrorBody, LEADS_API_PATH } from "./contract";

export type DynamicSubmitPayload = {
  values: Record<string, string>;
  consentAccepted: boolean;
  source?: string;
};

export type DynamicSubmitResult =
  | { ok: true; message: string; submissionNumber: number }
  | { ok: false; message: string; errors?: Record<string, string> };

const NETWORK_ERROR_MESSAGE =
  "No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.";

export async function submitDynamicLead(
  payload: DynamicSubmitPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<DynamicSubmitResult> {
  let response: Response;
  try {
    response = await fetchImpl(withBasePath(LEADS_API_PATH), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      return { ok: false, message: NETWORK_ERROR_MESSAGE };
    }
    throw error;
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok && body && typeof body === "object" && (body as { ok?: boolean }).ok === true) {
    const success = body as { message: string; submissionNumber: number };
    return { ok: true, message: success.message, submissionNumber: success.submissionNumber };
  }

  if (body && typeof body === "object") {
    const err = body as { message?: string; errors?: Record<string, string> };
    if (isLeadsErrorBody(body)) {
      return { ok: false, message: err.message ?? "No pudimos enviar tu consulta." };
    }
    return {
      ok: false,
      message: err.message ?? "Revisá los campos del formulario.",
      errors: err.errors,
    };
  }

  return { ok: false, message: "El servidor respondió de una forma inesperada." };
}