import catalog from "@/content/catalog.json";

const MODELS = catalog.models as { id: string; name: string }[];
const DEALERS = catalog.dealers as { id: string; name: string }[];

export function resolveModelLabel(modelId: string): string {
  const id = modelId.trim();
  if (!id) return "—";
  return MODELS.find((m) => m.id === id)?.name ?? "No disponible";
}

export function resolveDealerLabel(
  dealerId: string,
  publishedOptions?: Array<{ label: string; value: string }>,
): string {
  const id = dealerId.trim();
  if (!id) return "—";
  const fromForm = publishedOptions?.find((o) => o.value === id)?.label;
  if (fromForm) return fromForm;
  return DEALERS.find((d) => d.id === id)?.name ?? "No disponible";
}