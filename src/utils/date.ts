const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today as `YYYY-MM-DD` in the user's local timezone. */
export function todayISO(): string {
  return toISODate(new Date());
}

export function toISODate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Validates that a string is a real calendar day in `YYYY-MM-DD` form.
 * Rejects well-formed nonsense like `2026-02-31`, which `new Date` would
 * silently roll over into March.
 */
export function isValidISODate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = parseISODate(value);
  return parsed !== null && toISODate(parsed) === value;
}

/**
 * Parses an ISO day into a Date at *local* midnight.
 *
 * `new Date("2026-08-26")` is parsed as UTC midnight, which formats as the
 * previous day for anyone west of Greenwich. Building the date from its parts
 * keeps the calendar day the user picked.
 */
export function parseISODate(value: string): Date | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

const longFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** Compact form for chips and previews, e.g. `Fri 28 Aug`. */
export function formatDateShort(value: string): string {
  const date = parseISODate(value);
  return date ? shortFormatter.format(date) : value;
}

export function formatDateLong(value: string): string {
  const date = parseISODate(value);
  return date ? longFormatter.format(date) : value;
}

/** `Today` / `Tomorrow` / `Yesterday`, or `null` when the day is further out. */
export function relativeDayLabel(value: string): string | null {
  const date = parseISODate(value);
  if (!date) return null;
  const diffDays = Math.round((date.getTime() - startOfToday().getTime()) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  return null;
}

/** True when the day is strictly before today. */
export function isPast(value: string): boolean {
  const date = parseISODate(value);
  if (!date) return false;
  return date.getTime() < startOfToday().getTime();
}

/** A new date N days from the given one, without mutating it. */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + days);
  return result;
}

/** Midnight today, in local time. */
export function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}
