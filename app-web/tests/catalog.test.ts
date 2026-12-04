import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  findActiveModelById,
  getActiveDealerIds,
  getActiveDealers,
  getActiveModelIds,
  getActiveModels,
  loadCatalog,
} from "@/lib/catalog/repository";

describe("catalogo-inicial", () => {
  it("expone exactamente 7 modelos y 10 concesionarios activos", () => {
    const catalog = loadCatalog();
    expect(getActiveModels(catalog)).toHaveLength(7);
    expect(getActiveDealers(catalog)).toHaveLength(10);
  });

  it("usa IDs únicos e inmutables en la fuente JSON", () => {
    const raw = JSON.parse(
      readFileSync(
        path.join(process.cwd(), "data", "catalogo-inicial.json"),
        "utf8",
      ),
    ) as { models: Array<{ id: string }>; dealers: Array<{ id: string }> };

    const modelIds = raw.models.map((item) => item.id);
    const dealerIds = raw.dealers.map((item) => item.id);

    expect(new Set(modelIds).size).toBe(modelIds.length);
    expect(new Set(dealerIds).size).toBe(dealerIds.length);
    expect(modelIds).toContain("speed-400");
  });

  it("solo acepta ?modelo para IDs activos", () => {
    expect(findActiveModelById("speed-400")?.name).toBe("Speed 400");
    expect(findActiveModelById("modelo-inventado")).toBeNull();
    expect(getActiveModelIds()).toContain("tiger-sport-660");
    expect(getActiveDealerIds()).toContain("triumph-leloir");
  });
});
