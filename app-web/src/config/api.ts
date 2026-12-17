/**
 * Normaliza la URL base de la API NestJS.
 * Los controladores ya incluyen el prefijo `/api/...`; no duplicar `/api` en la variable de entorno.
 */
export function normalizeApiBaseUrl(raw: string | undefined): string {
  const trimmed = raw?.trim().replace(/\/$/, "") ?? "";
  if (!trimmed) {
    return "";
  }
  if (trimmed.endsWith("/api")) {
    return trimmed.slice(0, -4);
  }
  return trimmed;
}

/** Servidor Next (Route Handlers, RSC). */
export function getServerApiBaseUrl(): string {
  return normalizeApiBaseUrl(process.env.API_BASE_URL);
}

/** Cliente (panel /admin en el navegador). */
export function getPublicApiBaseUrl(): string {
  return normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
}

export function isApiConfigured(): boolean {
  return getServerApiBaseUrl().length > 0;
}

export function joinApiUrl(base: string, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base.replace(/\/$/, "")}${normalizedPath}`;
}