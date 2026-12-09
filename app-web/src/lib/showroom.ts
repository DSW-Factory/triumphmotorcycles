/** Índice circular: permite recorrer el selector en ambos sentidos sin salir del rango. */
export function wrapIndex(index: number, length: number): number {
  if (length <= 0) {
    throw new Error("El showroom necesita al menos un modelo.");
  }
  return ((index % length) + length) % length;
}

/** Indicador editorial de posición, p. ej. "01 / 07", calculado desde el catálogo. */
export function formatPosition(index: number, total: number): string {
  const digits = Math.max(2, String(total).length);
  const pad = (value: number) => String(value).padStart(digits, "0");
  return `${pad(index + 1)} / ${pad(total)}`;
}

/**
 * Sentido del cambio para orientar el desplazamiento horizontal de la imagen.
 * Toma el camino más corto en el recorrido circular.
 */
export function changeDirection(from: number, to: number, length: number): 1 | -1 {
  if (from === to) {
    return 1;
  }
  const forward = wrapIndex(to - from, length);
  return forward <= length / 2 ? 1 : -1;
}
