import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import {
  allClearedForDate,
  completedClearedForDate,
  initialState as initialTodosState,
  taskAdded,
  taskDeleted,
  taskEstimateChanged,
  taskTitleEdited,
  taskToggled,
} from "../features/todos/todosSlice";
import type { TodosState } from "../features/todos/todosSlice";
import { dailyCapacityChanged, initialSettingsState } from "../features/settings/settingsSlice";
import type { SettingsState } from "../features/settings/settingsSlice";
import type { Task } from "../features/todos/types";
import { CAPACITY_BOUNDS, ESTIMATE_BOUNDS } from "../features/todos/constants";
import { clampMinutes } from "../utils/duration";
import { isValidISODate } from "../utils/date";

const STORAGE_KEY = "todo-list-with-date:v3";
/** Written by versions before task estimates existed: a bare array of tasks. */
const LEGACY_TASKS_KEY = "todo-list-with-date:v2";
const WRITE_DEBOUNCE_MS = 300;

interface PersistedState {
  todos: TodosState;
  settings: SettingsState;
}

/** localStorage throws in Safari private mode and when the quota is exceeded. */
function safeRead(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Persistence is a nicety; losing it must never break the running app.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Rebuilds one task, or returns null if it is beyond saving.
 *
 * `estimateMinutes` is treated as optional rather than required: tasks written
 * by the version before estimates existed simply do not have it, and defaulting
 * is a better outcome for those users than discarding their data.
 */
function parseTask(value: unknown): Task | null {
  if (!isRecord(value)) return null;

  const { id, title, date, isCompleted, createdAt, estimateMinutes } = value;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof title !== "string" || title.trim().length === 0) return null;
  if (typeof date !== "string" || !isValidISODate(date)) return null;
  if (typeof isCompleted !== "boolean") return null;
  if (typeof createdAt !== "number" || !Number.isFinite(createdAt)) return null;

  // A non-number here means the record predates estimates, so it is defaulted
  // rather than rejected.
  const estimate =
    typeof estimateMinutes === "number"
      ? clampMinutes(estimateMinutes, ESTIMATE_BOUNDS)
      : ESTIMATE_BOUNDS.fallback;

  return { id, title, date, isCompleted, createdAt, estimateMinutes: estimate };
}

function toTodosState(tasks: Task[]): TodosState {
  const entities: Record<string, Task> = {};
  for (const task of tasks) entities[task.id] = task;
  return { ...initialTodosState, ids: tasks.map((task) => task.id), entities };
}

function parseTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return [];
  // Per-task validation, so one bad record costs one task rather than the board.
  return value
    .map(parseTask)
    .filter((task): task is Task => task !== null);
}

function parseSettings(value: unknown): SettingsState {
  if (!isRecord(value)) return initialSettingsState;
  const { dailyCapacityMinutes } = value;
  if (typeof dailyCapacityMinutes !== "number" || !Number.isFinite(dailyCapacityMinutes)) {
    return initialSettingsState;
  }
  // Same guarantee `dailyCapacityChanged` enforces on every write: a stored
  // value outside the reducer's own bounds must not reach the running app.
  return { dailyCapacityMinutes: clampMinutes(dailyCapacityMinutes, CAPACITY_BOUNDS) };
}

/**
 * Reads saved state, preferring the current format and falling back to the
 * pre-estimates one. Returns undefined when there is nothing usable, so each
 * reducer falls back to its own initial state.
 *
 * Everything here is untrusted input: it may have been written by an older
 * version of the app or edited by hand.
 */
export function loadPersistedState(): PersistedState | undefined {
  const current = safeRead(STORAGE_KEY);
  if (current) {
    try {
      const parsed: unknown = JSON.parse(current);
      if (isRecord(parsed)) {
        const tasks = parseTasks(parsed.tasks);
        return { todos: toTodosState(tasks), settings: parseSettings(parsed.settings) };
      }
    } catch {
      // Fall through to the legacy key rather than losing everything.
    }
  }

  const legacy = safeRead(LEGACY_TASKS_KEY);
  if (legacy) {
    try {
      const tasks = parseTasks(JSON.parse(legacy));
      if (tasks.length > 0) {
        return { todos: toTodosState(tasks), settings: initialSettingsState };
      }
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export const persistenceListener = createListenerMiddleware();

persistenceListener.startListening({
  matcher: isAnyOf(
    taskAdded,
    taskTitleEdited,
    taskEstimateChanged,
    taskToggled,
    taskDeleted,
    completedClearedForDate,
    allClearedForDate,
    dailyCapacityChanged,
  ),
  async effect(_action, listenerApi) {
    // Collapse bursts (typing, rapid toggles, dragging a slider) into one write.
    listenerApi.cancelActiveListeners();
    await listenerApi.delay(WRITE_DEBOUNCE_MS);

    const { todos, settings } = listenerApi.getState() as PersistedState;
    const tasks = todos.ids
      .map((id) => todos.entities[id])
      .filter((task): task is Task => task !== undefined);

    safeWrite(STORAGE_KEY, JSON.stringify({ tasks, settings }));
  },
});
