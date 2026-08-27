/** Upper bound on a task name, enforced by both the create and rename inputs. */
export const MAX_TITLE_LENGTH = 200;

/**
 * Bounds are grouped with their fallback so they can be passed to
 * `clampMinutes` as one argument, keeping the three ranges from drifting apart.
 */
export const ESTIMATE_BOUNDS = {
  min: 1,
  max: 24 * 60,
  /** Used when a task is added without an explicit estimate. */
  fallback: 30,
} as const;

export const CAPACITY_BOUNDS = {
  min: 30,
  max: 24 * 60,
  /** A working day, used until the user sets their own capacity. */
  fallback: 6 * 60,
} as const;

/** Offered in the per-task estimate dropdown. */
export const ESTIMATE_PRESETS_MINUTES = [5, 10, 15, 30, 45, 60, 90, 120, 180, 240, 480] as const;

/** Offered in the daily capacity dropdown. */
export const CAPACITY_PRESETS_MINUTES = [
  60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 660, 720,
] as const;
