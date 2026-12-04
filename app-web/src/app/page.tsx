import { LandingView } from "@/components/LandingView";
import {
  findActiveModelById,
  getActiveDealers,
  getActiveModels,
  loadCatalog,
} from "@/lib/catalog/repository";
import { isDemoModeEnabled } from "@/lib/env";

type HomePageProps = {
  searchParams: Promise<{ modelo?: string | string[] }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const rawModelo = Array.isArray(params.modelo)
    ? params.modelo[0]
    : params.modelo;

  const catalog = loadCatalog();
  const models = getActiveModels(catalog);
  const dealers = getActiveDealers(catalog);
  const preselected = findActiveModelById(rawModelo, catalog);

  const initialModelId = preselected?.id ?? "";

  return (
    <LandingView
      key={initialModelId || "no-model"}
      models={models}
      dealers={dealers}
      initialModelId={initialModelId}
      demoMode={isDemoModeEnabled()}
    />
  );
}
