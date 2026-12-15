import { getActiveModels } from "@/lib/catalog";

/** Preselección por `?modelo=<id>` solo si el modelo está activo en el catálogo. */
export function resolveInitialModelId(modelo: string | undefined): string {
  const candidate = modelo?.trim();
  if (!candidate) {
    return "";
  }
  const activeIds = getActiveModels().map((model) => model.id);
  return activeIds.includes(candidate) ? candidate : "";
}