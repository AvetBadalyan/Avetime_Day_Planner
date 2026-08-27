/** A single task. `date` is an ISO calendar day (`YYYY-MM-DD`), never a timestamp. */
export interface Task {
  id: string;
  title: string;
  date: string;
  /**
   * How long the task is expected to take, in minutes. Stored as minutes rather
   * than a formatted string so it can be summed without re-parsing.
   */
  estimateMinutes: number;
  isCompleted: boolean;
  createdAt: number;
}

/** Everything derived about one day, counted in a single pass over its tasks. */
export interface DayMeasure {
  total: number;
  completed: number;

  plannedMinutes: number;
  remainingMinutes: number;
  completedMinutes: number;
  capacityMinutes: number;

  /**
   * Minutes by which the day's whole plan exceeds capacity; 0 when it fits.
   *
   * Measured against `plannedMinutes` rather than `remainingMinutes`, because
   * finished work has already spent part of the day: having done 3h of a 6h day
   * leaves 3h for everything still outstanding, not 6h.
   */
  overBookedMinutes: number;
}

/** A measured day, labelled with which day it is. */
export interface DaySummary extends DayMeasure {
  date: string;
}
