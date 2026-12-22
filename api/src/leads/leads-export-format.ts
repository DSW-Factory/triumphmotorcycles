export type LeadExportPreview = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export function buildLeadPreviewFromAnswers(
  answers: { fieldKey: string; value: string }[],
): LeadExportPreview {
  const map = Object.fromEntries(answers.map((a) => [a.fieldKey, a.value]));
  return {
    firstName: map.firstName ?? "",
    lastName: map.lastName ?? "",
    email: map.email ?? "",
    phone: map.phone ?? "",
  };
}

/** Nombre mostrado en listado admin: mismas piezas que la tabla, sin rellenar vacíos. */
export function formatLeadExportContact(preview: LeadExportPreview): string {
  return [preview.firstName, preview.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}