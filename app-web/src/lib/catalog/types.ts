export type CatalogModel = {
  id: string;
  name: string;
  active: boolean;
  order: number;
};

export type CatalogDealer = {
  id: string;
  name: string;
  active: boolean;
  order: number;
};

export type Catalog = {
  version: string;
  source?: string;
  models: CatalogModel[];
  dealers: CatalogDealer[];
};
