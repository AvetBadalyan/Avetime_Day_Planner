import { createEntityAdapter, createSlice, nanoid } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { Task } from "./types";
import { ESTIMATE_BOUNDS } from "./constants";
import { clampMinutes } from "../../utils/duration";

/**
 * Tasks are stored flat and keyed by id rather than nested under their date.
 *
 * The original shape was `{ [date]: Task[] }`, which meant every reader had to
 * remember that an unknown date yields `undefined` — the source of the crash on
 * deep-linking to a day. A flat collection has no such hole: grouping by date is
 * derived in the selectors instead.
 */
export const todosAdapter = createEntityAdapter<Task>({
  sortComparer: (a, b) => a.createdAt - b.createdAt,
});

export const initialState = todosAdapter.getInitialState();
export type TodosState = typeof initialState;

const todosSlice = createSlice({
  name: "todos",
  initialState,
  reducers: {
    taskAdded: {
      reducer(state, action: PayloadAction<Task>) {
        todosAdapter.addOne(state, action.payload);
      },
      /**
       * Id and timestamp are generated here, not in the reducer body: reducers
       * must stay pure so that replaying the same action always produces the
       * same state.
       */
      prepare(title: string, date: string, estimateMinutes: number = ESTIMATE_BOUNDS.fallback) {
        return {
          payload: {
            id: nanoid(),
            title: title.trim(),
            date,
            estimateMinutes: clampMinutes(estimateMinutes, ESTIMATE_BOUNDS),
            isCompleted: false,
            createdAt: Date.now(),
          } satisfies Task,
        };
      },
    },

    taskTitleEdited(state, action: PayloadAction<{ id: string; title: string }>) {
      const { id, title } = action.payload;
      const trimmed = title.trim();
      if (!trimmed) return;
      todosAdapter.updateOne(state, { id, changes: { title: trimmed } });
    },

    taskEstimateChanged(state, action: PayloadAction<{ id: string; estimateMinutes: number }>) {
      const { id, estimateMinutes } = action.payload;
      todosAdapter.updateOne(state, {
        id,
        changes: { estimateMinutes: clampMinutes(estimateMinutes, ESTIMATE_BOUNDS) },
      });
    },

    taskToggled(state, action: PayloadAction<string>) {
      const task = state.entities[action.payload];
      if (task) task.isCompleted = !task.isCompleted;
    },

    taskDeleted(state, action: PayloadAction<string>) {
      todosAdapter.removeOne(state, action.payload);
    },

    completedClearedForDate(state, action: PayloadAction<string>) {
      const date = action.payload;
      const idsToRemove = state.ids.filter((id) => {
        const task = state.entities[id];
        return task?.date === date && task.isCompleted;
      });
      todosAdapter.removeMany(state, idsToRemove);
    },

    allClearedForDate(state, action: PayloadAction<string>) {
      const date = action.payload;
      const idsToRemove = state.ids.filter((id) => state.entities[id]?.date === date);
      todosAdapter.removeMany(state, idsToRemove);
    },
  },
});

export const {
  taskAdded,
  taskTitleEdited,
  taskEstimateChanged,
  taskToggled,
  taskDeleted,
  completedClearedForDate,
  allClearedForDate,
} = todosSlice.actions;

export default todosSlice.reducer;
