import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { BASE_PATH, withBasePath } from "@/config/site";

describe("rutas públicas", () => {
  it("no usa basePath en next.config", () => {
    expect(BASE_PATH).toBe("");
    expect(nextConfig.basePath).toBeUndefined();
  });

  it("deja las rutas absolutas sin prefijo extra", () => {
    expect(withBasePath("/api/leads")).toBe("/api/leads");
    expect(withBasePath("/images/speed-400.jpg")).toBe("/images/speed-400.jpg");
    expect(withBasePath("/")).toBe("/");
  });

  it("rechaza rutas relativas", () => {
    expect(() => withBasePath("api/leads")).toThrow();
  });
});