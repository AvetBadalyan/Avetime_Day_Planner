/**
 * Formats a minute count the way a person would say it: `45m`, `2h`, `1h 30m`.
 *
 * Durations are held as minutes throughout the app, so this is the single place
 * that decides how they read on screen.
 */
export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  if (minutes === 0) return "0m";

  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  if (hours === 0) return `${remainder}m`;
  if (remainder === 0) return `${hours}h`;
  return `${hours}h ${remainder}m`;
}

/** Long form for screen readers, where `1h 30m` would be read out as letters. */
export function describeDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  if (remainder > 0 || hours === 0) {
    parts.push(`${remainder} minute${remainder === 1 ? "" : "s"}`);
  }
  return parts.join(" ");
}

/**
 * Forces a minute count into a whole number inside `[min, max]`, falling back
 * when it is not a usable number at all.
 *
 * Every entry point that accepts a duration goes through here — the reducers,
 * the parser and the stored-state reader — so a duration can never reach the
 * store as a fraction, a negative, or `NaN`.
 */
export function clampMinutes(
  minutes: number,
  { min, max, fallback }: { min: number; max: number; fallback: number },
): number {
  if (!Number.isFinite(minutes)) return fallback;
  return Math.min(max, Math.max(min, Math.round(minutes)));
}

/**
 * The preset list for a `<select>`, with the current value spliced in if it is
 * not already one of the presets — otherwise a stored 25m would silently
 * display as whichever option happened to be first.
 */
export function presetsIncluding(presets: readonly number[], current: number): number[] {
  return presets.includes(current) ? [...presets] : [...presets, current].sort((a, b) => a - b);
}
