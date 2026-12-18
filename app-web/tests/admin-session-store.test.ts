import { afterEach, describe, expect, it } from "vitest";
import {
  clearCachedAdminSession,
  isAdminSessionCacheFresh,
  readCachedAdminSession,
  writeCachedAdminSession,
} from "@/lib/api/admin-session-store";

describe("admin-session-store", () => {
  afterEach(() => {
    clearCachedAdminSession();
  });

  it("reutiliza sesión reciente", () => {
    const user = {
      id: "u1",
      email: "a@test.com",
      name: "Admin",
      role: "ADMIN" as const,
    };
    writeCachedAdminSession(user, "csrf");
    expect(readCachedAdminSession()?.user).toEqual(user);
    expect(isAdminSessionCacheFresh()).toBe(true);
  });

  it("limpieza vacía caché", () => {
    writeCachedAdminSession({
      id: "u1",
      email: "a@test.com",
      name: "Admin",
      role: "ADMIN",
    });
    clearCachedAdminSession();
    expect(readCachedAdminSession()).toBeNull();
    expect(isAdminSessionCacheFresh()).toBe(false);
  });
});