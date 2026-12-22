import { describe, expect, it } from "vitest";
import {
  buildLeadPreviewFromAnswers,
  formatLeadExportContact,
} from "../src/leads/leads-export-format";

describe("leads-export-format", () => {
  it("arma contacto como en el listado admin", () => {
    expect(
      formatLeadExportContact({
        firstName: "Ana",
        lastName: "García",
        email: "",
        phone: "",
      }),
    ).toBe("Ana García");
    expect(
      formatLeadExportContact({
        firstName: "  ",
        lastName: "",
        email: "x@y.com",
        phone: "",
      }),
    ).toBe("");
  });

  it("lee preview desde respuestas almacenadas", () => {
    const preview = buildLeadPreviewFromAnswers([
      { fieldKey: "firstName", value: "Lu" },
      { fieldKey: "email", value: "lu@test.com" },
    ]);
    expect(preview.firstName).toBe("Lu");
    expect(preview.lastName).toBe("");
    expect(preview.email).toBe("lu@test.com");
    expect(preview.phone).toBe("");
  });
});