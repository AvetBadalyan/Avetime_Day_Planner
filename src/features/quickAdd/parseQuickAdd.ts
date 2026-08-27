import { addDays, startOfToday, toISODate } from "../../utils/date";
import { ESTIMATE_BOUNDS } from "../todos/constants";
import { clampMinutes } from "../../utils/duration";

/**
 * A span of the input that was recognised as something other than the title,
 * kept so the title can have it cut out and the UI can show what was understood.
 */
interface Match<T> {
  value: T;
  text: string;
  start: number;
  end: number;
}

interface QuickAddResult {
  title: string;
  date: string;
  estimateMinutes: number;
  /** The text that produced `date`, or null when the date was defaulted. */
  matchedDateText: string | null;
  /** The text that produced `estimateMinutes`, or null when defaulted. */
  matchedEstimateText: string | null;
}

const WEEKDAYS = [
  ["sunday", "sun"],
  ["monday", "mon"],
  ["tuesday", "tue", "tues"],
  ["wednesday", "wed"],
  ["thursday", "thu", "thur", "thurs"],
  ["friday", "fri"],
  ["saturday", "sat"],
] as const;

const MONTHS = [
  ["january", "jan"],
  ["february", "feb"],
  ["march", "mar"],
  ["april", "apr"],
  ["may"],
  ["june", "jun"],
  ["july", "jul"],
  ["august", "aug"],
  ["september", "sep", "sept"],
  ["october", "oct"],
  ["november", "nov"],
  ["december", "dec"],
] as const;

const WEEKDAY_WORDS = WEEKDAYS.flatMap((names) => [...names]).join("|");
const MONTH_WORDS = MONTHS.flatMap((names) => [...names]).join("|");


function weekdayIndex(word: string): number | null {
  const lower = word.toLowerCase();
  for (const [index, names] of WEEKDAYS.entries()) {
    if ((names as readonly string[]).includes(lower)) return index;
  }
  return null;
}

function monthIndex(word: string): number | null {
  const lower = word.toLowerCase();
  for (const [index, names] of MONTHS.entries()) {
    if ((names as readonly string[]).includes(lower)) return index;
  }
  return null;
}

/**
 * Ordered longest-form-first: `1h30m` must be tried before a bare `1h`, or the
 * minutes would be left behind in the title. Module-scoped since none of these
 * regexes depend on the input being parsed.
 */
const DURATION_PATTERNS: { regex: RegExp; toMinutes: (groups: string[]) => number }[] = [
  {
    // 1h30m, 1 h 30 m, 1h 30
    regex: /\b(\d{1,2})\s*(?:h|hr|hrs|hour|hours)\s*(\d{1,2})\s*(?:m|min|mins|minute|minutes)?\b/i,
    toMinutes: ([hours, minutes]) => Number(hours) * 60 + Number(minutes),
  },
  {
    // 1.5h, 2h, 2 hours
    regex: /\b(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:h|hr|hrs|hour|hours)\b/i,
    toMinutes: ([hours]) => Number(String(hours).replace(",", ".")) * 60,
  },
  {
    // 90m, 90 minutes
    regex: /\b(\d{1,4})\s*(?:m|min|mins|minute|minutes)\b/i,
    toMinutes: ([minutes]) => Number(minutes),
  },
];

/** Finds a duration such as `90m`, `2h`, `1h30`, `1h 30m` or `1.5h`. */
function findDuration(input: string): Match<number> | null {
  for (const { regex, toMinutes } of DURATION_PATTERNS) {
    const found = regex.exec(input);
    if (!found) continue;
    const minutes = toMinutes(found.slice(1));
    if (!Number.isFinite(minutes) || minutes <= 0) continue;
    return {
      value: clampMinutes(minutes, ESTIMATE_BOUNDS),
      text: found[0],
      start: found.index,
      end: found.index + found[0].length,
    };
  }
  return null;
}

/**
 * Resolves a bare day-and-month. A date already past this year is read as next
 * year, since a task is far likelier to be upcoming than eleven months stale.
 */
function resolveMonthDay(day: number, month: number | null, today: Date): Date | null {
  if (month === null || day < 1 || day > 31) return null;
  const thisYear = new Date(today.getFullYear(), month, day);
  if (thisYear.getMonth() !== month) return null; // rejects 31 February
  return thisYear.getTime() < today.getTime()
    ? new Date(today.getFullYear() + 1, month, day)
    : thisYear;
}

/**
 * Ordered most-specific-first, so `next friday` wins over `friday` and `day
 * after tomorrow` is never read as just `tomorrow`. Module-scoped: `today` is
 * threaded through `resolve` as a parameter rather than captured, so these
 * regexes — several built from the module-level weekday/month word lists —
 * only need to be compiled once.
 */
const DATE_RESOLVERS: {
  regex: RegExp;
  resolve: (groups: (string | undefined)[], today: Date) => Date | null;
}[] = [
  {
    // 2026-08-27
    regex: /\b(\d{4})-(\d{2})-(\d{2})\b/,
    resolve: ([year, month, day]) => new Date(Number(year), Number(month) - 1, Number(day)),
  },
  {
    // in 3 days, in 2 weeks
    regex: /\bin\s+(\d{1,3})\s+(day|days|week|weeks)\b/i,
    resolve: ([amount, unit], today) =>
      addDays(today, Number(amount) * (String(unit).toLowerCase().startsWith("week") ? 7 : 1)),
  },
  { regex: /\bday after tomorrow\b/i, resolve: (_groups, today) => addDays(today, 2) },
  { regex: /\b(?:tomorrow|tmr|tmrw)\b/i, resolve: (_groups, today) => addDays(today, 1) },
  { regex: /\b(?:today|tonight)\b/i, resolve: (_groups, today) => today },
  { regex: /\byesterday\b/i, resolve: (_groups, today) => addDays(today, -1) },
  { regex: /\bnext\s+week\b/i, resolve: (_groups, today) => addDays(today, 7) },
  {
    // next friday: the occurrence in the following week, never this one
    regex: new RegExp(`\\bnext\\s+(${WEEKDAY_WORDS})\\b`, "i"),
    resolve: ([word], today) => {
      const target = weekdayIndex(String(word));
      if (target === null) return null;
      const sameWeekOffset = (target - today.getDay() + 7) % 7;
      return addDays(today, sameWeekOffset === 0 ? 7 : sameWeekOffset + 7);
    },
  },
  {
    // 27 aug, 27 august
    regex: new RegExp(`\\b(\\d{1,2})\\s+(${MONTH_WORDS})\\b`, "i"),
    resolve: ([day, month], today) => resolveMonthDay(Number(day), monthIndex(String(month)), today),
  },
  {
    // aug 27, august 27
    regex: new RegExp(`\\b(${MONTH_WORDS})\\s+(\\d{1,2})\\b`, "i"),
    resolve: ([month, day], today) => resolveMonthDay(Number(day), monthIndex(String(month)), today),
  },
  {
    // friday: the soonest Friday, today included
    regex: new RegExp(`\\b(?:on\\s+)?(${WEEKDAY_WORDS})\\b`, "i"),
    resolve: ([word], today) => {
      const target = weekdayIndex(String(word));
      if (target === null) return null;
      return addDays(today, (target - today.getDay() + 7) % 7);
    },
  },
];

/** Finds a date expression and resolves it against `today`. */
function findDate(input: string, today: Date): Match<string> | null {
  for (const { regex, resolve } of DATE_RESOLVERS) {
    const found = regex.exec(input);
    if (!found) continue;
    const resolved = resolve(found.slice(1), today);
    if (!resolved || Number.isNaN(resolved.getTime())) continue;
    return {
      value: toISODate(resolved),
      text: found[0],
      start: found.index,
      end: found.index + found[0].length,
    };
  }
  return null;
}

/** Cuts the matched spans out of the input and tidies the leftover whitespace. */
function stripMatches(input: string, matches: Match<unknown>[]): string {
  let result = input;
  // Back to front, so earlier indices stay valid as later spans are removed.
  for (const match of [...matches].sort((a, b) => b.start - a.start)) {
    result = `${result.slice(0, match.start)} ${result.slice(match.end)}`;
  }
  return result
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

/**
 * Turns one line of text into a task.
 *
 * `gym tomorrow 90m` becomes the title `gym`, tomorrow's date and a 90 minute
 * estimate. Anything unrecognised stays in the title, and anything absent falls
 * back to today and the default estimate.
 *
 * `today` is a parameter rather than read from the clock inside, so the caller
 * fixes the reference point and this stays a pure function.
 */
export function parseQuickAdd(input: string, today: Date = startOfToday()): QuickAddResult {
  const duration = findDuration(input);

  /*
   * The date is searched with the duration blanked out (rather than removed) so
   * that indices still line up with the original string, and so a duration like
   * `2h` cannot be re-read as a day number.
   */
  const withoutDuration = duration
    ? input.slice(0, duration.start) +
      " ".repeat(duration.end - duration.start) +
      input.slice(duration.end)
    : input;
  const date = findDate(withoutDuration, today);

  const matches: Match<unknown>[] = [duration, date].filter((match) => match !== null);
  const strippedTitle = stripMatches(input, matches);

  /*
   * When the recognised parts were the entire input there is no title left, so
   * the text is taken literally instead: typing just `tomorrow` gives a task
   * called "tomorrow" rather than a nameless one dated tomorrow.
   */
  if (strippedTitle.length === 0) {
    return {
      title: input.trim(),
      date: toISODate(today),
      estimateMinutes: ESTIMATE_BOUNDS.fallback,
      matchedDateText: null,
      matchedEstimateText: null,
    };
  }

  return {
    title: strippedTitle,
    date: date?.value ?? toISODate(today),
    estimateMinutes: duration?.value ?? ESTIMATE_BOUNDS.fallback,
    matchedDateText: date?.text.trim() ?? null,
    matchedEstimateText: duration?.text.trim() ?? null,
  };
}
