/** Servidor Next (Route Handlers, RSC). */
export function getServerApiBaseUrl(): string {
  return process.env.API_BASE_URL?.trim().replace(/\/$/, "") ?? "";
}

/** Cliente (panel /admin en el navegador). */
export function getPublicApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, "") ?? "";
}

export function isApiConfigured(): boolean {
  return getServerApiBaseUrl().length > 0;
}