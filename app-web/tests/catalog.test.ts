import { describe, expect, it } from "vitest";
import rawCatalog from "@/content/catalog.json";
import { catalog, getActiveDealers, getActiveModels, parseCatalog } from "@/lib/catalog";

const EXPECTED_MODELS = [
  "Speed 400",
  "Scrambler 400 X",
  "Scrambler 400 XC",
  "Tracker 400",
  "Thruxton 400",
  "Tiger sport 660",
  "Tiger 900 Desert Edition",
];

const EXPECTED_DEALERS = [
  "Buenos Aires - Martínez",
  "Buenos Aires - Pilar",
  "Buenos Aires - Puerto Madero",
  "Buenos Aires - Leloir",
  "Rosario",
  "Córdoba",
  "Tucumán",
  "Mendoza",
  "Catamarca",
  "Chaco",
];

describe("catálogo operativo", () => {
  it("tiene exactamente los 7 modelos del brief, en orden", () => {
    expect(getActiveModels().map((model) => model.name)).toEqual(EXPECTED_MODELS);
  });

  it("tiene exactamente los 10 concesionarios del brief, en orden", () => {
    expect(getActiveDealers().map((dealer) => dealer.name)).toEqual(EXPECTED_DEALERS);
  });

  it("usa IDs estables, únicos y en kebab-case", () => {
    const modelIds = catalog.models.map((model) => model.id);
    const dealerIds = catalog.dealers.map((dealer) => dealer.id);
    expect(new Set(modelIds).size).toBe(7);
    expect(new Set(dealerIds).size).toBe(10);
    for (const id of [...modelIds, ...dealerIds]) {
      expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(id).not.toMatch(/^\d+$/);
    }
  });

  it("conserva los IDs de modelos del catálogo suministrado", () => {
    expect(catalog.models.map((model) => model.id)).toEqual([
      "speed-400",
      "scrambler-400-x",
      "scrambler-400-xc",
      "tracker-400",
      "thruxton-400",
      "tiger-sport-660",
      "tiger-900-desert-edition",
    ]);
  });

  it("no incluye fotografías sin aprobar", () => {
    expect(catalog.models.every((model) => model.image === null)).toBe(true);
  });

  it("los IDs no cambian si se reordena el archivo", () => {
    const reversed = parseCatalog({
      ...rawCatalog,
      models: [...rawCatalog.models].reverse(),
    });
    expect(reversed.models.find((model) => model.name === "Speed 400")?.id).toBe("speed-400");
  });

  it("excluye elementos inactivos sin alterar el resto", () => {
    const parsed = parseCatalog({
      ...rawCatalog,
      models: rawCatalog.models.map((model) =>
        model.id === "tracker-400" ? { ...model, active: false } : model,
      ),
    });
    expect(getActiveModels(parsed).map((model) => model.id)).not.toContain("tracker-400");
    expect(getActiveModels(parsed)).toHaveLength(6);
  });

  it("rechaza IDs duplicados o mal formados", () => {
    const duplicated = {
      ...rawCatalog,
      dealers: [...rawCatalog.dealers, rawCatalog.dealers[0]],
    };
    expect(() => parseCatalog(duplicated)).toThrow(/duplicado/);

    const badId = {
      ...rawCatalog,
      models: [{ id: "Speed 400", name: "Speed 400", active: true, image: null }],
    };
    expect(() => parseCatalog(badId)).toThrow(/kebab-case/);
  });
});
