import { describe, expect, it } from "vitest";
import { getActiveModels } from "@/lib/catalog";
import { changeDirection, formatPosition, wrapIndex } from "@/lib/showroom";

describe("showroom", () => {
  it("recorre el catálogo en forma circular", () => {
    expect(wrapIndex(7, 7)).toBe(0);
    expect(wrapIndex(-1, 7)).toBe(6);
    expect(wrapIndex(3, 7)).toBe(3);
    expect(() => wrapIndex(0, 0)).toThrow();
  });

  it("formatea la posición con dos dígitos desde el total del catálogo", () => {
    const total = getActiveModels().length;
    expect(total).toBe(7);
    expect(formatPosition(0, total)).toBe("01 / 07");
    expect(formatPosition(6, total)).toBe("07 / 07");
    expect(formatPosition(9, 120)).toBe("010 / 120");
  });

  it("elige el sentido más corto del cambio", () => {
    expect(changeDirection(0, 1, 7)).toBe(1);
    expect(changeDirection(1, 0, 7)).toBe(-1);
    expect(changeDirection(0, 6, 7)).toBe(-1);
    expect(changeDirection(6, 0, 7)).toBe(1);
  });
});
