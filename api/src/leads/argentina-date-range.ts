export const ARGENTINA_TIMEZONE = "America/Argentina/Buenos_Aires";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Buenos Aires no usa horario de verano desde 2009: siempre UTC−3 respecto a UTC. */
const ARGENTINA_UTC_OFFSET_HOURS = 3;

function parseYmd(dateStr: string): { year: number; month: number; day: number } {
  if (!DATE_RE.test(dateStr)) {
    throw new Error(`Fecha inválida: ${dateStr}`);
  }
  const [year, month, day] = dateStr.split("-").map((part) => Number(part));
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Fecha inválida: ${dateStr}`);
  }
  return { year, month, day };
}

/** Instant UTC del inicio del día calendario en Argentina (00:00:00.000). */
export function argentinaDayStartUtc(dateStr: string): Date {
  const { year, month, day } = parseYmd(dateStr);
  return new Date(Date.UTC(year, month - 1, day, ARGENTINA_UTC_OFFSET_HOURS, 0, 0, 0));
}

/** Instant UTC del fin del día calendario en Argentina (23:59:59.999). */
export function argentinaDayEndUtc(dateStr: string): Date {
  const { year, month, day } = parseYmd(dateStr);
  return new Date(Date.UTC(year, month - 1, day + 1, ARGENTINA_UTC_OFFSET_HOURS - 1, 59, 59, 999));
}