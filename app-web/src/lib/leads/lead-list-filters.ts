export type LeadFilters = {
  status: string;
  dealerId: string;
  email: string;
  from: string;
  to: string;
  q: string;
};

export const EMPTY_LEAD_FILTERS: LeadFilters = {
  status: "",
  dealerId: "",
  email: "",
  from: "",
  to: "",
  q: "",
};

export const LEAD_FILTER_DEBOUNCE_MS = 350;

export function areLeadFiltersEmpty(filters: LeadFilters): boolean {
  return Object.values(filters).every((v) => v.trim().length === 0);
}

/** Valores enviados a la API: campos de texto con debounce aplicado en la UI. */
export function leadFiltersForQuery(ui: LeadFilters, debounced: Pick<LeadFilters, "email" | "q">): LeadFilters {
  return { ...ui, email: debounced.email, q: debounced.q };
}

/** Mismos filtros que el listado, sin paginación (exportación). */
export function buildLeadsFilterParams(filters: LeadFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value.trim()) params.set(key, value.trim());
  }
  return params;
}

export function buildLeadsSearchParams(
  page: number,
  pageSize: number,
  filters: LeadFilters,
): URLSearchParams {
  const params = buildLeadsFilterParams(filters);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  return params;
}

export function leadsQueryCacheKey(page: number, pageSize: number, filters: LeadFilters): string {
  return `${page}:${pageSize}:${JSON.stringify(filters)}`;
}