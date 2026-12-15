import type { LeadPayload } from "./payload";

export const INTEGRATION_NOT_CONFIGURED_CODE = "INTEGRATION_NOT_CONFIGURED";

export type LeadIntegrationSuccess = {
  ok: true;
  /** Identificador externo opcional (Salesforce, CRM, etc.). */
  externalId?: string;
};

export type LeadIntegrationFailure = {
  ok: false;
  code: string;
  message: string;
};

export type LeadIntegrationResult = LeadIntegrationSuccess | LeadIntegrationFailure;

/**
 * Punto único de envío hacia destinos externos (Salesforce, persistencia, outbox).
 * Hoy no hay credenciales ni documentación: no realiza llamadas de red.
 */
export async function dispatchLead(payload: LeadPayload): Promise<LeadIntegrationResult> {
  void payload;
  return {
    ok: false,
    code: INTEGRATION_NOT_CONFIGURED_CODE,
    message:
      "La integración de consultas con Salesforce y el almacenamiento durable todavía no está configurada.",
  };
}