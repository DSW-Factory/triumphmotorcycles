/**
 * Prefijo público de la aplicación. Next.js lo agrega automáticamente a
 * `<Link>`, rutas y recursos de `/_next`, pero NO a `fetch` ni a `src` de
 * imágenes con ruta de texto: para esos casos usar `withBasePath`.
 */
export const BASE_PATH = "/landing";

export function withBasePath(path: string): string {
  if (!path.startsWith("/")) {
    throw new Error(`La ruta debe comenzar con "/": ${path}`);
  }
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) {
    throw new Error(`La ruta ya incluye ${BASE_PATH}: ${path}`);
  }
  return path === "/" ? BASE_PATH : `${BASE_PATH}${path}`;
}

export const MODELS_SECTION_ID = "modelos";
export const FORM_SECTION_ID = "consulta";