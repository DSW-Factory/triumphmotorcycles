import { getPublicApiBaseUrl, joinApiUrl } from "@/config/api";
import { clearCachedAdminSession } from "@/lib/api/admin-session-store";

const CSRF_COOKIE_NAME = "triumph_csrf";
const CSRF_HEADER = "x-csrf-token";

/** Token CSRF en memoria: en despliegues cross-origin la cookie vive en el dominio de la API. */
let cachedCsrfToken: string | undefined;

type ApiErrorPayload = {
  ok?: boolean;
  code?: string;
  message?: string;
  error?: string;
  statusCode?: number;
};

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

function formatAdminApiError(status: number, body: ApiErrorPayload, requestUrl: string): string {
  if (status === 404 && typeof body.message === "string" && body.message.startsWith("Cannot GET")) {
    return (
      "La API no reconoce la ruta solicitada (404 de enrutamiento). " +
      "Revisá NEXT_PUBLIC_API_BASE_URL en Vercel: debe ser el host de la API sin sufijo /api " +
      `(p. ej. sin duplicar /api en la URL final: ${requestUrl}).`
    );
  }
  if (status === 404 && body.code === "DRAFT_NOT_FOUND") {
    return (
      "La API respondió que no hay borrador (código DRAFT_NOT_FOUND). " +
      "Suele indicar una imagen de EasyPanel anterior al fix de inicialización de borrador: " +
      "reconstruí y redesplegá el servicio API desde la rama main actualizada."
    );
  }
  if (body.code === "CSRF_INVALID") {
    return "Token CSRF inválido. Volvé a iniciar sesión en el panel.";
  }
  if (body.code === "UNAUTHORIZED") {
    return "Sesión inválida o expirada. Iniciá sesión nuevamente.";
  }
  if (body.code === "FILE_DIMENSIONS_INVALID" && body.message) {
    return body.message;
  }
  if (body.code === "FILE_DECODE_FAILED") {
    return "No se pudo leer el archivo. Probá con otro formato o exportación.";
  }
  if (body.code === "FILE_TYPE_INVALID") {
    return "Formato no admitido para el panel multimedia.";
  }
  if (body.code === "LEADS_EXPORT_EMPTY" && body.message) {
    return body.message;
  }
  return body.message ?? body.error ?? `Error de API (HTTP ${status})`;
}

/** Descarga binaria (p. ej. exportación Excel) con la misma sesión admin que adminFetch. */
export async function adminDownload(path: string): Promise<Blob> {
  const base = getPublicApiBaseUrl();
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL no configurada.");
  }
  const requestUrl = joinApiUrl(base, path);
  const response = await fetch(requestUrl, { credentials: "include" });
  const contentType = response.headers.get("content-type") ?? "";
  if (!response.ok) {
    if (contentType.includes("application/json")) {
      const body = (await response.json().catch(() => ({}))) as ApiErrorPayload;
      if (response.status === 401) {
        clearCachedAdminSession();
      }
      throw new Error(formatAdminApiError(response.status, body, requestUrl));
    }
    throw new Error(`Error de API (HTTP ${response.status})`);
  }
  return response.blob();
}

export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getPublicApiBaseUrl();
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL no configurada.");
  }

  const headers = new Headers(init?.headers ?? {});
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;
  if (!headers.has("Content-Type") && init?.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }
  if (methodNeedsCsrf(init?.method)) {
    const csrf = readCsrfCookie();
    if (csrf) {
      headers.set(CSRF_HEADER, csrf);
    }
  }

  const requestUrl = joinApiUrl(base, path);
  const response = await fetch(requestUrl, {
    ...init,
    credentials: "include",
    headers,
  });
  const body = (await response.json().catch(() => ({}))) as T & ApiErrorPayload;
  if (!response.ok) {
    if (response.status === 401) {
      clearCachedAdminSession();
    }
    throw new Error(formatAdminApiError(response.status, body, requestUrl));
  }
  return body;
}

export async function adminDiscardFormMedia(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await adminFetch("/api/admin/form/media/discard", {
    method: "POST",
    body: JSON.stringify({ paths }),
  });
}

export async function adminUploadFormMedia(file: File): Promise<{
  publicPath: string;
  kind: "image" | "video";
  width: number;
  height: number;
  alt: string;
}> {
  const form = new FormData();
  form.append("file", file);
  const result = await adminFetch<{
    ok: boolean;
    media: {
      publicPath: string;
      kind: "image" | "video";
      width: number;
      height: number;
      alt: string;
    };
  }>("/api/admin/form/media", { method: "POST", body: form });
  return result.media;
}

export async function adminLogout(): Promise<void> {
  try {
    await adminFetch("/api/admin/auth/logout", { method: "POST" });
  } finally {
    setAdminCsrfToken(undefined);
    clearCachedAdminSession();
  }
}

export type ApiHealthResponse = {
  ok: boolean;
  status: string;
  build?: { commit: string | null; formDraftBootstrap: boolean };
};

/** Diagnóstico: versión desplegada de la API (sin credenciales). */
export async function fetchApiHealth(): Promise<ApiHealthResponse | null> {
  const base = getPublicApiBaseUrl();
  if (!base) return null;
  try {
    const res = await fetch(joinApiUrl(base, "/health"), { credentials: "omit" });
    if (!res.ok) return null;
    return (await res.json()) as ApiHealthResponse;
  } catch {
    return null;
  }
}