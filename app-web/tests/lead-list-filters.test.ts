import { describe, expect, it } from "vitest";
import {
  EMPTY_LEAD_FILTERS,
  areLeadFiltersEmpty,
  buildLeadsFilterParams,
  buildLeadsSearchParams,
  leadFiltersForQuery,
  leadsQueryCacheKey,
} from "@/lib/leads/lead-list-filters";

describe("lead-list-filters", () => {
  it("detecta filtros vacíos", () => {
    expect(areLeadFiltersEmpty(EMPTY_LEAD_FILTERS)).toBe(true);
    expect(areLeadFiltersEmpty({ ...EMPTY_LEAD_FILTERS, status: "RECEIVED" })).toBe(false);
    expect(areLeadFiltersEmpty({ ...EMPTY_LEAD_FILTERS, q: "  " })).toBe(true);
  });

  it("combina UI con email y q debounced", () => {
    const ui = { ...EMPTY_LEAD_FILTERS, email: "typing@", q: "abc", status: "CLOSED" };
    const query = leadFiltersForQuery(ui, { email: "typed@test.com", q: "ab" });
    expect(query.email).toBe("typed@test.com");
    expect(query.q).toBe("ab");
    expect(query.status).toBe("CLOSED");
  });

  it("arma params de filtros sin paginación para exportar", () => {
    const filters = {
      ...EMPTY_LEAD_FILTERS,
      status: "PROCESSING",
      q: "triumph",
    };
    const params = buildLeadsFilterParams(filters);
    expect(params.has("page")).toBe(false);
    expect(params.get("status")).toBe("PROCESSING");
    expect(params.get("q")).toBe("triumph");
  });

  it("arma query params sin claves vacías", () => {
    const filters = {
      ...EMPTY_LEAD_FILTERS,
      status: "RECEIVED",
      email: "a@b.com",
      q: "",
    };
    const params = buildLeadsSearchParams(2, 20, filters);
    expect(params.get("page")).toBe("2");
    expect(params.get("pageSize")).toBe("20");
    expect(params.get("status")).toBe("RECEIVED");
    expect(params.get("email")).toBe("a@b.com");
    expect(params.has("q")).toBe(false);
  });

  it("genera clave estable para deduplicar", () => {
    const a = leadsQueryCacheKey(1, 20, { ...EMPTY_LEAD_FILTERS, q: "x" });
    const b = leadsQueryCacheKey(1, 20, { ...EMPTY_LEAD_FILTERS, q: "x" });
    const c = leadsQueryCacheKey(2, 20, { ...EMPTY_LEAD_FILTERS, q: "x" });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});