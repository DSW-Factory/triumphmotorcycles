import { LandingMain } from "@/components/LandingMain";
import { resolveInitialModelId } from "@/lib/lead/initialModel";

type LandingPageProps = {
  searchParams: Promise<{ modelo?: string }>;
};

export default async function LandingPage({ searchParams }: LandingPageProps) {
  const params = await searchParams;
  const initialModelId = resolveInitialModelId(params.modelo);
  return <LandingMain initialModelId={initialModelId} />;
}