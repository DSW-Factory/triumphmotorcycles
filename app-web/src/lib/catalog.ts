import rawCatalog from "@/content/catalog.json";

/** Imagen servida desde `public/`. `src` es relativo a `public/` y comienza con "/". */
export type ApprovedImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type CatalogModel = {
  id: string;
  name: string;
  active: boolean;
  image: ApprovedImage | null;
  /** ID en Salesforce u otro CRM; pendiente de datos oficiales. */
  salesforceId: string | null;
};

export type CatalogDealer = {
  id: string;
  name: string;
  active: boolean;
  province: string | null;
  city: string | null;
  salesforceId: string | null;
};

export type Catalog = {
  version: string;
  models: CatalogModel[];
  dealers: CatalogDealer[];
};

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseImage(value: unknown, where: string): ApprovedImage | null {
  if (value === null) {
    return null;
  }
  if (
    !isRecord(value) ||
    typeof value.src !== "string" ||
    !value.src.startsWith("/") ||
    typeof value.alt !== "string" ||
    value.alt.trim() === "" ||
    typeof value.width !== "number" ||
    typeof value.height !== "number"
  ) {
    throw new Error(`Catálogo inválido: imagen mal definida en ${where}.`);
  }
  return {
    src: value.src,
    alt: value.alt,
    width: value.width,
    height: value.height,
  };
}

function optionalString(value: unknown, where: string): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Catálogo inválido: ${where} debe ser texto o null.`);
  }
  return value.trim();
}

function parseEntries<T>(
  list: unknown,
  kind: "models" | "dealers",
  build: (entry: Record<string, unknown>, id: string, name: string) => T,
): T[] {
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error(`Catálogo inválido: "${kind}" debe ser una lista no vacía.`);
  }
  const seen = new Set<string>();
  return list.map((entry, index) => {
    const where = `${kind}[${index}]`;
    if (!isRecord(entry)) {
      throw new Error(`Catálogo inválido: ${where} no es un objeto.`);
    }
    const { id, name, active } = entry;
    if (typeof id !== "string" || !ID_PATTERN.test(id)) {
      throw new Error(`Catálogo inválido: ${where}.id debe ser kebab-case.`);
    }
    if (seen.has(id)) {
      throw new Error(`Catálogo inválido: id duplicado "${id}" en ${kind}.`);
    }
    seen.add(id);
    if (typeof name !== "string" || name.trim() === "") {
      throw new Error(`Catálogo inválido: ${where}.name vacío.`);
    }
    if (typeof active !== "boolean") {
      throw new Error(`Catálogo inválido: ${where}.active debe ser booleano.`);
    }
    return build(entry, id, name);
  });
}

export function parseCatalog(input: unknown): Catalog {
  if (!isRecord(input) || typeof input.version !== "string") {
    throw new Error("Catálogo inválido: falta version.");
  }
  return {
    version: input.version,
    models: parseEntries(input.models, "models", (entry, id, name) => ({
      id,
      name,
      active: entry.active === true,
      image: parseImage(entry.image ?? null, `models.${id}`),
      salesforceId: optionalString(entry.salesforceId, `models.${id}.salesforceId`),
    })),
    dealers: parseEntries(input.dealers, "dealers", (entry, id, name) => ({
      id,
      name,
      active: entry.active === true,
      province: optionalString(entry.province, `dealers.${id}.province`),
      city: optionalString(entry.city, `dealers.${id}.city`),
      salesforceId: optionalString(entry.salesforceId, `dealers.${id}.salesforceId`),
    })),
  };
}

/** Catálogo operativo de la aplicación (fuente: `src/content/catalog.json`). */
export const catalog: Catalog = parseCatalog(rawCatalog);

/** El orden de presentación es el orden del archivo; los IDs no dependen de él. */
export function getActiveModels(source: Catalog = catalog): CatalogModel[] {
  return source.models.filter((model) => model.active);
}

export function getActiveDealers(source: Catalog = catalog): CatalogDealer[] {
  return source.dealers.filter((dealer) => dealer.active);
}
