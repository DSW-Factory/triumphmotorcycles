import { describe, expect, it } from "vitest";
import { LeadsService } from "../src/leads/leads.service";

describe("LeadsService.updateStatus", () => {
  it("rechaza estados inválidos", async () => {
    const service = new LeadsService(null as never, null as never);
    await expect(service.updateStatus("id", "INVALID")).rejects.toMatchObject({
      code: "INVALID_STATUS",
    });
  });
});