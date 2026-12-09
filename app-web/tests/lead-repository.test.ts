import { afterEach, describe, expect, it, vi } from "vitest";
import { submitLead } from "@/lib/lead/repository";
import type { LeadFormValues } from "@/lib/lead/schema";

const sample: LeadFormValues = {
  firstName: "Ana",
  lastName: "García",
  phone: "+541155551234",
  email: "ana@example.com",
  modelId: "speed-400",
  dealerId: "triumph-buenos-aires",
  message: "",
  privacyAccepted: true,
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("submitLead etapa A", () => {
  it("falla de forma explícita sin almacenamiento ni demo", async () => {
    vi.stubEnv("DEMO_MODE", "false");
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "development");
    vi.stubEnv("LEADS_STORAGE_CONFIGURED", "false");

    const result = await submitLead(sample, "22222222-2222-4222-8222-222222222222");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("STORAGE_NOT_CONFIGURED");
    }
  });

  it("permite demo solo fuera de producción", async () => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "development");
    vi.stubEnv("LEADS_STORAGE_CONFIGURED", "false");

    const result = await submitLead(sample, "33333333-3333-4333-8333-333333333333");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.mode).toBe("demo");
    }
  });

  it("nunca activa demo en producción aunque DEMO_MODE=true", async () => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("LEADS_STORAGE_CONFIGURED", "false");

    const result = await submitLead(sample, "44444444-4444-4444-8444-444444444444");
    expect(result.ok).toBe(false);
  });
});
