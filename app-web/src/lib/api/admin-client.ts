import { getPublicApiBaseUrl } from "@/config/api";

const CSRF_COOKIE_NAME = "triumph_csrf";
const CSRF_HEADER = "x-csrf-token";

/** Token CSRF en memoria: en despliegues cross-origin la cookie vive en el dominio de la API. */
let cachedCsrfToken: string | undefined;

export function setAdminCsrfToken(token: string | undefined): void {
  const trimmed = token?.trim();
  cachedCsrfToken = trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function readCsrfCookie(): string | undefined {
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }
  if (typeof document === "undefined") {
    return undefined;
  }
  const escaped = CSRF_COOKIE_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

function methodNeedsCsrf(method?: string): boolean {
  const verb = (method ?? "GET").toUpperCase();
  return !["GET", "HEAD", "OPTIONS"].includes(verb);
}

export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getPublicApiBaseUrl();
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL no configurada.");
  }

  const headers = new Headers(init?.headers ?? {});
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (methodNeedsCsrf(init?.method)) {
    const csrf = readCsrfCookie();
    if (csrf) {
      headers.set(CSRF_HEADER, csrf);
    }
  }

  const response = await fetch(`${base}${path}`, {
    ...init,
    credentials: "include",
    headers,
  });
  const body = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) {
    throw new Error(body.message ?? "Error de API");
  }
  return body;
}

export async function adminLogout(): Promise<void> {
  try {
    await adminFetch("/api/admin/auth/logout", { method: "POST" });
  } finally {
    setAdminCsrfToken(undefined);
  }
}