import { DynamicLeadExperience } from "@/components/DynamicLeadExperience";
import { LeadExperience } from "@/components/LeadExperience";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SkipLink } from "@/components/SkipLink";
import { FORM_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import { fetchPublishedForm } from "@/lib/form/fetch-public-form";
import { getActiveDealers, getActiveModels } from "@/lib/catalog";

type LandingMainProps = {
  initialModelId?: string;
};

export async function LandingMain({ initialModelId = "" }: LandingMainProps) {
  const publishedForm = await fetchPublishedForm();

  return (
    <>
      <SkipLink href={`#${FORM_SECTION_ID}`} label={campaign.header.skipToForm} />
      <SiteHeader />
      <main>
        {publishedForm ? (
          <DynamicLeadExperience form={publishedForm} initialModelId={initialModelId} />
        ) : (
          <LeadExperience
            models={getActiveModels()}
            dealers={getActiveDealers()}
            initialModelId={initialModelId}
          />
        )}
      </main>
      <SiteFooter />
    </>
  );
}