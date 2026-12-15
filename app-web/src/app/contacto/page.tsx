import { LandingMain } from "@/components/LandingMain";
import { resolveInitialModelId } from "@/lib/lead/initialModel";

type ContactoPageProps = {
  searchParams: Promise<{ modelo?: string }>;
};

export default async function ContactoPage({ searchParams }: ContactoPageProps) {
  const params = await searchParams;
  const initialModelId = resolveInitialModelId(params.modelo);
  return <LandingMain initialModelId={initialModelId} />;
}