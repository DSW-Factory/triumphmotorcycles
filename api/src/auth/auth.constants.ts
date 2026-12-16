export const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME ?? "triumph_admin_session";
export const CSRF_COOKIE = process.env.CSRF_COOKIE_NAME ?? "triumph_csrf";
export const SESSION_HEADER_CSRF = "x-csrf-token";