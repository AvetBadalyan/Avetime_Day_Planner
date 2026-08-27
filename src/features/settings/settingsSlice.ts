import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../app/store";
import { clampMinutes } from "../../utils/duration";
import { CAPACITY_BOUNDS } from "../todos/constants";

export interface SettingsState {
  /** How many minutes of work the user considers a full day. */
  dailyCapacityMinutes: number;
}

export const initialSettingsState: SettingsState = {
  dailyCapacityMinutes: CAPACITY_BOUNDS.fallback,
};

const settingsSlice = createSlice({
  name: "settings",
  initialState: initialSettingsState,
  reducers: {
    /**
     * Clamped in the reducer rather than at the call site, so no caller can put
     * the store into a state the UI cannot render — a zero or negative capacity
     * would make every day infinitely overbooked.
     */
    dailyCapacityChanged(state, action: PayloadAction<number>) {
      state.dailyCapacityMinutes = clampMinutes(action.payload, CAPACITY_BOUNDS);
    },
  },
});

export function selectDailyCapacityMinutes(state: RootState): number {
  return state.settings.dailyCapacityMinutes;
}

export const { dailyCapacityChanged } = settingsSlice.actions;
export default settingsSlice.reducer;
