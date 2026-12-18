import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Contrato estático: prepareAndPublish debe sincronizar borrador y publicación
 * dentro de una misma transacción Prisma (rollback conjunto ante fallo).
 */
describe("prepareAndPublish atomicidad", () => {
  it("usa una sola $transaction para sync + publishDraftInTransaction", () => {
    const source = readFileSync(resolve(__dirname, "../src/form/form.service.ts"), "utf8");
    const fnStart = source.indexOf("async prepareAndPublish");
    const fnEnd = source.indexOf("async publish(userId: string)", fnStart);
    const body = source.slice(fnStart, fnEnd);

    expect(body).toContain("$transaction");
    expect(body).toContain("syncDraftFromDtoInTransaction");
    expect(body).toContain("publishDraftInTransaction");
    expect(body).not.toMatch(/}\s*;\s*return this\.publish\(userId\)/);
  });
});