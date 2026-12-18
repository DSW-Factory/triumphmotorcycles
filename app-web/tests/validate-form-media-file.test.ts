import { describe, expect, it } from "vitest";
import { aspectRatioMatches } from "@/lib/form/split-visual-media-spec";

describe("validate-form-media-file helpers", () => {
  it("coincide con proporción 5:7", () => {
    expect(aspectRatioMatches(1600, 2240)).toBe(true);
    expect(aspectRatioMatches(1920, 1080)).toBe(false);
  });
});