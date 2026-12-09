import {
  LEADS_NOT_ENABLED_CODE,
  LEADS_NOT_ENABLED_MESSAGE,
  type LeadsErrorBody,
} from "@/lib/lead/contract";

export const dynamic = "force-dynamic";

/**
 * Etapa 1: la recepción no está habilitada. El cuerpo de la solicitud no se
 * lee, no se guarda y no se registra en logs.
 */
export function POST(): Response {
  const body: LeadsErrorBody = {
    ok: false,
    code: LEADS_NOT_ENABLED_CODE,
    message: LEADS_NOT_ENABLED_MESSAGE,
  };
  return Response.json(body, {
    status: 503,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
