import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "../../app/store";
import { todosAdapter } from "./todosSlice";
import { selectDailyCapacityMinutes } from "../settings/settingsSlice";
import { addDays, parseISODate, toISODate } from "../../utils/date";
import type { DayMeasure, DaySummary, Task } from "./types";

/**
 * Shared frozen empty array. Returning a fresh `[]` for unknown dates would give
 * a new reference on every call and re-render every subscriber forever.
 */
const NO_TASKS: readonly Task[] = Object.freeze([]);

/** How far ahead a suggestion will look for a day with room. */
export const SEARCH_HORIZON_DAYS = 21;

const adapterSelectors = todosAdapter.getSelectors<RootState>((state) => state.todos);
const selectAllTasks = adapterSelectors.selectAll;

/** Minutes by which `plannedMinutes` exceeds `capacityMinutes`; 0 when it fits. */
export function overBookedMinutesFor(plannedMinutes: number, capacityMinutes: number): number {
  return Math.max(0, plannedMinutes - capacityMinutes);
}

/**
 * Counts and sums a day's tasks against its capacity in one pass.
 *
 * Completed work still counts towards the total, because it has already
 * consumed part of the day. A 6h day with 3h done and 4h outstanding is over by
 * an hour, even though the outstanding work alone would have fitted.
 */
function measureDay(tasks: readonly Task[], capacityMinutes: number): DayMeasure {
  let completed = 0;
  let completedMinutes = 0;
  let remainingMinutes = 0;

  for (const task of tasks) {
    if (task.isCompleted) {
      completed += 1;
      completedMinutes += task.estimateMinutes;
    } else {
      remainingMinutes += task.estimateMinutes;
    }
  }

  const plannedMinutes = completedMinutes + remainingMinutes;

  return {
    total: tasks.length,
    completed,
    plannedMinutes,
    remainingMinutes,
    completedMinutes,
    capacityMinutes,
    overBookedMinutes: overBookedMinutesFor(plannedMinutes, capacityMinutes),
  };
}

/** Tasks bucketed by ISO day, recomputed only when the task list changes. */
const selectTasksGroupedByDate = createSelector([selectAllTasks], (tasks) => {
  const tasksByDate = new Map<string, Task[]>();
  for (const task of tasks) {
    const bucket = tasksByDate.get(task.date);
    if (bucket) bucket.push(task);
    else tasksByDate.set(task.date, [task]);
  }
  return tasksByDate;
});

export function selectTasksForDate(state: RootState, date: string): readonly Task[] {
  return selectTasksGroupedByDate(state).get(date) ?? NO_TASKS;
}

export const selectDayMeasure = createSelector(
  [selectTasksForDate, selectDailyCapacityMinutes],
  measureDay,
);

/**
 * One entry per day that has tasks, oldest first.
 *
 * ISO days sort correctly as plain strings, so there is no need to build `Date`
 * objects just to compare them.
 */
export const selectDaySummaries = createSelector(
  [selectTasksGroupedByDate, selectDailyCapacityMinutes],
  (tasksByDate, capacityMinutes): DaySummary[] =>
    [...tasksByDate.entries()]
      .map(([date, tasks]) => ({ date, ...measureDay(tasks, capacityMinutes) }))
      .sort((a, b) => a.date.localeCompare(b.date)),
);

/** Days carrying more than they can hold. */
export const selectOverbookedDays = createSelector([selectDaySummaries], (days) =>
  days.filter((day) => day.overBookedMinutes > 0),
);

export const selectOverallProgress = createSelector([selectAllTasks], (tasks) => ({
  total: tasks.length,
  completed: tasks.reduce((count, task) => count + (task.isCompleted ? 1 : 0), 0),
}));

/**
 * The first upcoming day that could absorb `minutesNeeded` on top of what it
 * already carries, or null if no day within the horizon can.
 *
 * Days holding no tasks are candidates too, which is why this walks the calendar
 * rather than only the days present in the store.
 */
export function selectFirstDayWithRoom(
  state: RootState,
  fromDate: string,
  minutesNeeded: number,
): string | null {
  const start = parseISODate(fromDate);
  if (!start) return null;

  const tasksByDate = selectTasksGroupedByDate(state);
  const capacityMinutes = selectDailyCapacityMinutes(state);

  for (let offset = 1; offset <= SEARCH_HORIZON_DAYS; offset += 1) {
    const candidate = toISODate(addDays(start, offset));
    const tasks = tasksByDate.get(candidate) ?? NO_TASKS;
    if (measureDay(tasks, capacityMinutes).plannedMinutes + minutesNeeded <= capacityMinutes) {
      return candidate;
    }
  }
  return null;
}
