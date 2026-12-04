import { readFileSync } from "node:fs";
import path from "node:path";
import type { Catalog, CatalogDealer, CatalogModel } from "./types";

function resolveCatalogPath(): string {
  return path.join(process.cwd(), "data", "catalogo-inicial.json");
}

export function loadCatalog(): Catalog {
  const raw = readFileSync(resolveCatalogPath(), "utf8");
  const parsed = JSON.parse(raw) as Catalog;
  if (!Array.isArray(parsed.models) || !Array.isArray(parsed.dealers)) {
    throw new Error("Catálogo inválido: faltan models o dealers.");
  }
  return parsed;
}

export function getActiveModels(catalog: Catalog = loadCatalog()): CatalogModel[] {
  return catalog.models
    .filter((model) => model.active)
    .slice()
    .sort((a, b) => a.order - b.order);
}

export function getActiveDealers(
  catalog: Catalog = loadCatalog(),
): CatalogDealer[] {
  return catalog.dealers
    .filter((dealer) => dealer.active)
    .slice()
    .sort((a, b) => a.order - b.order);
}

export function findActiveModelById(
  modelId: string | null | undefined,
  catalog: Catalog = loadCatalog(),
): CatalogModel | null {
  if (!modelId) {
    return null;
  }
  return (
    getActiveModels(catalog).find((model) => model.id === modelId) ?? null
  );
}

export function getActiveModelIds(catalog: Catalog = loadCatalog()): string[] {
  return getActiveModels(catalog).map((model) => model.id);
}

export function getActiveDealerIds(catalog: Catalog = loadCatalog()): string[] {
  return getActiveDealers(catalog).map((dealer) => dealer.id);
}
