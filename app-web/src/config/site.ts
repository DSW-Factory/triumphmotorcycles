/**
 * Sin `basePath`: la app vive en la raíz del host. Next.js prefija `<Link>` y
 * `/_next`, pero no `fetch` ni `src` de imágenes con ruta de texto; usar
 * `withBasePath` en esos casos (hoy es identidad).
 */
export const BASE_PATH = "";

export function withBasePath(path: string): string {
  if (!path.startsWith("/")) {
    throw new Error(`La ruta debe comenzar con "/": ${path}`);
  }
  return path;
}

export const MODELS_SECTION_ID = "modelos";
export const FORM_SECTION_ID = "consulta";