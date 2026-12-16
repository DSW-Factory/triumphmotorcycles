import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/leads/route";
import { LEADS_NOT_ENABLED_CODE } from "@/lib/lead/contract";
import { submitLead } from "@/lib/lead/submit";
import type { LeadValues } from "@/lib/lead/validation";

const sample: LeadValues = {
  firstName: "Ana",
  lastName: "Prueba",
  phone: "11 5555-1234",
  email: "ana@example.com",
  modelId: "speed-400",
  dealerId: "triumph-rosario",
  message: "Mensaje de prueba",
};

const sampleSubmission = {
  values: sample,
  privacyConsent: false,
  privacyTextVersion: "pendiente-1",
};

describe("POST /api/leads (etapa 1)", () => {
  it("responde 503 con un mensaje controlado y sin caché", async () => {
    const response = await POST(new Request("http://localhost/api/leads", { method: "POST", body: "{}" }));
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body: unknown = await response.json();
    expect(body).toMatchObject({ ok: false, code: LEADS_NOT_ENABLED_CODE });
    expect(JSON.stringify(body)).toMatch(/no está habilitada/);
  });

  it("no devuelve ni registra los datos recibidos", async () => {
    const log = vi.spyOn(console, "log");
    const error = vi.spyOn(console, "error");
    const body = JSON.stringify(
      await (await POST(new Request("http://localhost/api/leads", { method: "POST", body: "{}" }))).json(),
    );
    expect(body).not.toContain(sample.email);
    expect(log).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    log.mockRestore();
    error.mockRestore();
  });
});

describe("submitLead (cliente)", () => {
  it("envía a /api/leads y devuelve el error controlado del servidor", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      POST(new Request("http://localhost/api/leads", { method: "POST", body: "{}" })),
    );
    const result = await submitLead(sampleSubmission, fetchMock);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/leads");
    expect(init?.method).toBe("POST");
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/no está habilitada/);
  });

  it("informa un error de red sin lanzar", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });
    const result = await submitLead(sampleSubmission, fetchMock);
    expect(result).toEqual({ ok: false, message: expect.stringMatching(/conectarnos/) });
  });

  it("nunca considera exitosa una respuesta 2xx en esta etapa", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ ok: true }, { status: 200 }));
    const result = await submitLead(sampleSubmission, fetchMock);
    expect(result.ok).toBe(false);
  });

  it("maneja respuestas de error que no son JSON", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("<html>", { status: 502 }));
    const result = await submitLead(sampleSubmission, fetchMock);
    expect(result).toEqual({ ok: false, message: expect.stringMatching(/inesperada/) });
  });
});
