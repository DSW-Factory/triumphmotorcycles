import {
  getActiveDealerIds,
  getActiveModelIds,
  loadCatalog,
} from "@/lib/catalog/repository";
import { submitLead } from "@/lib/lead/repository";
import { validateLeadForm } from "@/lib/lead/schema";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16_384;

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return Response.json(
      {
        ok: false,
        message: "Content-Type debe ser application/json.",
      },
      { status: 415 },
    );
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return Response.json(
      {
        ok: false,
        message: "El cuerpo de la solicitud supera el límite permitido.",
      },
      { status: 413 },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw) as unknown;
  } catch {
    return Response.json(
      { ok: false, message: "JSON inválido." },
      { status: 400 },
    );
  }

  const catalog = loadCatalog();
  const validation = validateLeadForm(payload, {
    activeModelIds: getActiveModelIds(catalog),
    activeDealerIds: getActiveDealerIds(catalog),
  });

  if (!validation.success) {
    return Response.json(
      {
        ok: false,
        fieldErrors: validation.fieldErrors,
        message: "Revisá los campos del formulario.",
      },
      { status: 400 },
    );
  }

  const headerKey = request.headers.get("idempotency-key");
  const idempotencyKey =
    validation.data.idempotencyKey ??
    headerKey ??
    crypto.randomUUID();

  const result = await submitLead(validation.data, idempotencyKey);

  if (!result.ok) {
    return Response.json(
      {
        ok: false,
        code: result.code,
        message: result.message,
      },
      { status: 503 },
    );
  }

  return Response.json(
    {
      ok: true,
      mode: result.mode,
      reference: result.reference,
    },
    { status: 200 },
  );
}
