import {
  isDemoModeEnabled,
  isLeadsStorageConfigured,
} from "@/lib/env";
import type { LeadFormValues } from "./schema";

export type LeadSubmitResult =
  | {
      ok: true;
      mode: "demo" | "stored";
      reference: string;
    }
  | {
      ok: false;
      code: "STORAGE_NOT_CONFIGURED" | "DEMO_DISABLED_IN_PRODUCTION";
      message: string;
    };

/**
 * Etapa A: no hay almacenamiento real.
 * - Producción / sin demo: falla explícita.
 * - Demo no productivo: acepta sin persistir PII.
 */
export async function submitLead(
  _payload: LeadFormValues,
  idempotencyKey: string,
): Promise<LeadSubmitResult> {
  if (isLeadsStorageConfigured()) {
    // Reservado para etapa B/C. No inventar persistencia aquí.
    return {
      ok: false,
      code: "STORAGE_NOT_CONFIGURED",
      message:
        "La configuración de almacenamiento de leads está incompleta. No se guardó la consulta.",
    };
  }

  if (isDemoModeEnabled()) {
    return {
      ok: true,
      mode: "demo",
      reference: `demo-${idempotencyKey.slice(0, 8)}`,
    };
  }

  return {
    ok: false,
    code: "STORAGE_NOT_CONFIGURED",
    message:
      "El almacenamiento de consultas aún no está configurado. La solicitud no se envió ni se guardó.",
  };
}
