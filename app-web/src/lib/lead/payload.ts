import type { Catalog, CatalogDealer, CatalogModel } from "@/lib/catalog";
import { catalog } from "@/lib/catalog";
import type { LeadValues } from "./validation";

export type LeadContact = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  message: string;
};

export type LeadSelection = {
  id: string;
  name: string;
  salesforceId: string | null;
};

export type LeadDealerSelection = LeadSelection & {
  province: string | null;
  city: string | null;
};

/** Contrato estable para persistencia, Salesforce u otros destinos backend. */
export type LeadPayload = {
  contact: LeadContact;
  model: LeadSelection;
  dealer: LeadDealerSelection;
  catalogVersion: string;
  privacyConsent: boolean;
  privacyTextVersion: string | null;
};

function toModelSelection(model: CatalogModel): LeadSelection {
  return {
    id: model.id,
    name: model.name,
    salesforceId: model.salesforceId ?? null,
  };
}

function toDealerSelection(dealer: CatalogDealer): LeadDealerSelection {
  return {
    id: dealer.id,
    name: dealer.name,
    salesforceId: dealer.salesforceId ?? null,
    province: dealer.province ?? null,
    city: dealer.city ?? null,
  };
}

export type BuildLeadPayloadInput = {
  values: LeadValues;
  privacyConsent: boolean;
  privacyTextVersion: string | null;
  source?: Catalog;
};

/**
 * Resuelve nombres e IDs oficiales del catálogo. Lanza si el modelo o concesionario
 * no está activo (el servidor debe repetir esta validación al habilitar recepción).
 */
export function buildLeadPayload(input: BuildLeadPayloadInput): LeadPayload {
  const source = input.source ?? catalog;
  const model = source.models.find(
    (entry) => entry.id === input.values.modelId && entry.active,
  );
  const dealer = source.dealers.find(
    (entry) => entry.id === input.values.dealerId && entry.active,
  );
  if (!model) {
    throw new Error("Modelo no disponible en el catálogo activo.");
  }
  if (!dealer) {
    throw new Error("Concesionario no disponible en el catálogo activo.");
  }

  return {
    contact: {
      firstName: input.values.firstName,
      lastName: input.values.lastName,
      phone: input.values.phone,
      email: input.values.email,
      message: input.values.message,
    },
    model: toModelSelection(model),
    dealer: toDealerSelection(dealer),
    catalogVersion: source.version,
    privacyConsent: input.privacyConsent,
    privacyTextVersion: input.privacyTextVersion,
  };
}