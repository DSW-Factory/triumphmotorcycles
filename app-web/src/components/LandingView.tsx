"use client";

import { useState } from "react";
import { DemoBanner } from "@/components/DemoBanner";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { LeadForm } from "@/components/LeadForm";
import { ModelCatalog } from "@/components/ModelCatalog";
import type { CatalogDealer, CatalogModel } from "@/lib/catalog/types";

type LandingViewProps = {
  models: CatalogModel[];
  dealers: CatalogDealer[];
  initialModelId: string;
  demoMode: boolean;
};

export function LandingView({
  models,
  dealers,
  initialModelId,
  demoMode,
}: LandingViewProps) {
  const [selectedModelId, setSelectedModelId] = useState(initialModelId);

  function selectModel(modelId: string) {
    setSelectedModelId(modelId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (modelId) {
        url.searchParams.set("modelo", modelId);
      } else {
        url.searchParams.delete("modelo");
      }
      window.history.replaceState({}, "", url.toString());
    }
  }

  return (
    <>
      {demoMode ? <DemoBanner /> : null}
      <Header />
      <main>
        <Hero />
        <ModelCatalog models={models} onSelectModel={selectModel} />
        <LeadForm
          models={models}
          dealers={dealers}
          selectedModelId={selectedModelId}
          onModelChange={selectModel}
          demoMode={demoMode}
        />
      </main>
      <Footer />
    </>
  );
}
