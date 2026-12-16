import { getServerApiBaseUrl } from "@/config/api";
import {
  LEADS_NOT_ENABLED_CODE,
  LEADS_NOT_ENABLED_MESSAGE,
  type LeadsErrorBody,
} from "@/lib/lead/contract";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const base = getServerApiBaseUrl();
  if (!base) {
    const body: LeadsErrorBody = {
      ok: false,
      code: LEADS_NOT_ENABLED_CODE,
      message: LEADS_NOT_ENABLED_MESSAGE,
    };
    return Response.json(body, {
      status: 503,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  }

  const payload = await request.text();
  const response = await fetch(`${base}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    cache: "no-store",
  });

  const text = await response.text();
  return new Response(text, {
    status: response.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}