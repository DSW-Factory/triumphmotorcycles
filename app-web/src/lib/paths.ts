/** basePath configured in next.config.ts */
export const BASE_PATH = "/landing";

export function withBasePath(path: string): string {
  if (!path.startsWith("/")) {
    return `${BASE_PATH}/${path}`;
  }
  if (path === "/") {
    return BASE_PATH;
  }
  return `${BASE_PATH}${path}`;
}

export const ROUTES = {
  home: "/",
  gracias: "/gracias",
  apiLeads: "/api/leads",
  formAnchor: "#consulta",
} as const;
