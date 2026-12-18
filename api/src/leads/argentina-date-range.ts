export const ARGENTINA_TIMEZONE = "America/Argentina/Buenos_Aires";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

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

function zonedParts(instant: Date, timeZone: string): ZonedParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(instant).filter((p) => p.type !== "literal").map((p) => [p.type, p.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

function matchesLocal(
  instant: Date,
  timeZone: string,
  target: { year: number; month: number; day: number },
  h: number,
  m: number,
  s: number,
): boolean {
  const z = zonedParts(instant, timeZone);
  return (
    z.year === target.year &&
    z.month === target.month &&
    z.day === target.day &&
    z.hour === h &&
    z.minute === m &&
    z.second === s
  );
}

/** Instant UTC del inicio del día calendario en Argentina (00:00:00.000). */
export function argentinaDayStartUtc(dateStr: string): Date {
  const target = parseYmd(dateStr);
  const anchor = Date.UTC(target.year, target.month - 1, target.day, 12, 0, 0);
  let t = anchor - 18 * 3_600_000;
  const limit = anchor + 18 * 3_600_000;
  while (t <= limit) {
    const instant = new Date(t);
    if (matchesLocal(instant, ARGENTINA_TIMEZONE, target, 0, 0, 0)) {
      return instant;
    }
    t += 1_000;
  }
  throw new Error(`No se pudo resolver el inicio del día ${dateStr} en ${ARGENTINA_TIMEZONE}`);
}

/** Instant UTC del fin del día calendario en Argentina (23:59:59.999). */
export function argentinaDayEndUtc(dateStr: string): Date {
  const target = parseYmd(dateStr);
  const anchor = Date.UTC(target.year, target.month - 1, target.day, 12, 0, 0);
  let t = anchor + 18 * 3_600_000;
  const limit = anchor + 30 * 3_600_000;
  while (t >= anchor - 6 * 3_600_000) {
    const instant = new Date(t);
    if (matchesLocal(instant, ARGENTINA_TIMEZONE, target, 23, 59, 59)) {
      return new Date(t + 999);
    }
    t -= 1_000;
  }
  throw new Error(`No se pudo resolver el fin del día ${dateStr} en ${ARGENTINA_TIMEZONE}`);
}