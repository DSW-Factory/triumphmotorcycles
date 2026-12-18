/** Identificador interno estable a partir de una etiqueta visible (solo para opciones nuevas). */
export function slugifyOptionValue(label: string): string {
  const ascii = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  const slug = ascii.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return slug || "opcion";
}

export function uniqueOptionValue(label: string, existingValues: string[]): string {
  const base = slugifyOptionValue(label);
  if (!existingValues.includes(base)) {
    return base;
  }
  let suffix = 2;
  while (existingValues.includes(`${base}_${suffix}`)) {
    suffix += 1;
  }
  return `${base}_${suffix}`;
}