import { LeadExperience } from "@/components/LeadExperience";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SkipLink } from "@/components/SkipLink";
import { FORM_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import { getActiveDealers, getActiveModels } from "@/lib/catalog";

type LandingMainProps = {
  initialModelId?: string;
};

export function LandingMain({ initialModelId = "" }: LandingMainProps) {
  return (
    <>
      <SkipLink href={`#${FORM_SECTION_ID}`} label={campaign.header.skipToForm} />
      <SiteHeader />
      <main>
        <LeadExperience
          models={getActiveModels()}
          dealers={getActiveDealers()}
          initialModelId={initialModelId}
        />
      </main>
      <SiteFooter />
    </>
  );
}