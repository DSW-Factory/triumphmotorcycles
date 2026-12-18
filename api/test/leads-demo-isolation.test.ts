import { describe, expect, it, afterEach } from "vitest";
import { DEMO_LEAD_SOURCE } from "../src/leads/leads-demo.service";
import { LeadsDemoService } from "../src/leads/leads-demo.service";

describe("LeadsDemoService", () => {
  const env = { ...process.env };

  afterEach(() => {
    process.env = { ...env };
  });

  it("marca solicitudes demo con source constante", () => {
    expect(DEMO_LEAD_SOURCE).toBe("__demo_seed__");
  });

  it("deshabilita herramientas demo en producción sin ALLOW_DEMO_LEADS", () => {
    process.env.NODE_ENV = "production";
    delete process.env.ALLOW_DEMO_LEADS;
    const service = new LeadsDemoService(null as never, null as never);
    expect(service.toolsEnabled()).toBe(false);
  });

  it("permite demo en desarrollo", () => {
    process.env.NODE_ENV = "development";
    const service = new LeadsDemoService(null as never, null as never);
    expect(service.toolsEnabled()).toBe(true);
  });

  it("reporta bloqueo por producción en status", async () => {
    process.env.NODE_ENV = "production";
    delete process.env.ALLOW_DEMO_LEADS;
    const prisma = {
      leadSubmission: { count: async () => 3 },
    };
    const service = new LeadsDemoService(prisma as never, null as never);
    const status = await service.statusSnapshot();
    expect(status.enabled).toBe(false);
    expect(status.blockReason).toBe("production");
    expect(status.existingDemoCount).toBe(3);
  });
});