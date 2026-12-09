import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { BASE_PATH, withBasePath } from "@/config/site";

describe("basePath", () => {
  it("está configurado como /landing en next.config", () => {
    expect(BASE_PATH).toBe("/landing");
    expect(nextConfig.basePath).toBe("/landing");
  });

  it("agrega el prefijo una sola vez a fetch e imágenes", () => {
    expect(withBasePath("/api/leads")).toBe("/landing/api/leads");
    expect(withBasePath("/images/speed-400.jpg")).toBe("/landing/images/speed-400.jpg");
    expect(withBasePath("/")).toBe("/landing");
  });

  it("rechaza rutas que ya incluyen el prefijo o son relativas", () => {
    expect(() => withBasePath("/landing/api/leads")).toThrow();
    expect(() => withBasePath("api/leads")).toThrow();
  });
});
