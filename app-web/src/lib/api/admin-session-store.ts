import type { AdminUser } from "@/components/admin/AdminSessionContext";

type StoredSession = {
  user: AdminUser;
  csrfToken?: string;
  validatedAt: number;
};

let stored: StoredSession | null = null;

/** Tiempo durante el cual no repetimos GET /api/admin/auth/me al cambiar de ruta. */
const SESSION_REUSE_MS = 5 * 60_000;

export function readCachedAdminSession(): StoredSession | null {
  return stored;
}

export function isAdminSessionCacheFresh(): boolean {
  if (!stored) return false;
  return Date.now() - stored.validatedAt < SESSION_REUSE_MS;
}

export function writeCachedAdminSession(user: AdminUser, csrfToken?: string): void {
  stored = { user, csrfToken, validatedAt: Date.now() };
}

export function touchCachedAdminSession(): void {
  if (stored) {
    stored = { ...stored, validatedAt: Date.now() };
  }
}

export function clearCachedAdminSession(): void {
  stored = null;
}