import { describe, expect, it } from "vitest";
import {
  ARGENTINA_TIMEZONE,
  argentinaDayEndUtc,
  argentinaDayStartUtc,
} from "../src/leads/argentina-date-range";

function formatInArgentina(instant: Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: ARGENTINA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(instant);
}

describe("argentina-date-range", () => {
  it("resuelve inicio y fin del día en Buenos Aires (UTC-3)", () => {
    const dateStr = "2026-12-18";
    const start = argentinaDayStartUtc(dateStr);
    const end = argentinaDayEndUtc(dateStr);

    expect(start.toISOString()).toBe("2026-12-18T03:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-19T02:59:59.999Z");

    expect(formatInArgentina(start)).toMatch(/18\/12\/2026.*00:00:00/);
    expect(formatInArgentina(end)).toMatch(/18\/12\/2026.*23:59:59/);
  });

  it("incluye un submittedAt en el último instante del día Argentina", () => {
    const end = argentinaDayEndUtc("2026-12-18");
    const submission = new Date("2026-12-19T02:59:59.500Z");
    const start = argentinaDayStartUtc("2026-12-18");
    expect(submission.getTime()).toBeGreaterThanOrEqual(start.getTime());
    expect(submission.getTime()).toBeLessThanOrEqual(end.getTime());
  });

  it("rechaza fechas mal formadas", () => {
    expect(() => argentinaDayStartUtc("18-12-2026")).toThrow();
  });

  it("resuelve rangos en tiempo acotado (sin búsqueda iterativa)", () => {
    const start = performance.now();
    for (let i = 0; i < 2000; i += 1) {
      argentinaDayStartUtc("2026-06-15");
      argentinaDayEndUtc("2026-12-18");
    }
    expect(performance.now() - start).toBeLessThan(50);
  });
});