export const LEADS_API_PATH = "/api/leads";

export const LEADS_NOT_ENABLED_CODE = "LEADS_NOT_ENABLED";

export const LEADS_NOT_ENABLED_MESSAGE =
  "La recepción de consultas todavía no está habilitada. No se guardó ni se envió ningún dato.";

export type LeadsErrorBody = {
  ok: false;
  code: string;
  message: string;
};

export function isLeadsErrorBody(value: unknown): value is LeadsErrorBody {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const body = value as Record<string, unknown>;
  return (
    body.ok === false &&
    typeof body.code === "string" &&
    typeof body.message === "string"
  );
}
