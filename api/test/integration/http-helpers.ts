import type { Response } from "supertest";

export function parseSetCookies(res: Response): Record<string, string> {
  const header = res.headers["set-cookie"];
  if (!header) {
    return {};
  }
  const lines = Array.isArray(header) ? header : [header];
  const cookies: Record<string, string> = {};
  for (const line of lines) {
    const first = line.split(";")[0] ?? "";
    const eq = first.indexOf("=");
    if (eq > 0) {
      cookies[first.slice(0, eq)] = first.slice(eq + 1);
    }
  }
  return cookies;
}

export function mergeCookies(
  current: Record<string, string>,
  res: Response,
): Record<string, string> {
  return { ...current, ...parseSetCookies(res) };
}

export function cookieHeader(cookies: Record<string, string>): string {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}