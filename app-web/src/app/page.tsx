import { LeadExperience } from "@/components/LeadExperience";
import { ReviewBanner } from "@/components/ReviewBanner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SkipLink } from "@/components/SkipLink";
import { FORM_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import { getActiveDealers, getActiveModels } from "@/lib/catalog";

export default function LandingPage() {
  return (
    <>
      <SkipLink href={`#${FORM_SECTION_ID}`} label={campaign.header.skipToForm} />
      <ReviewBanner message={campaign.review.banner} />
      <SiteHeader formOnPage />
      <main>
        {/* La portada vive dentro de LeadExperience porque su CTA comparte estado con el formulario. */}
        <LeadExperience models={getActiveModels()} dealers={getActiveDealers()} />
      </main>
      <SiteFooter />
    </>
  );
}
