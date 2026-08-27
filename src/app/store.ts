import { configureStore } from "@reduxjs/toolkit";
import todosReducer from "../features/todos/todosSlice";
import settingsReducer from "../features/settings/settingsSlice";
import { loadPersistedState, persistenceListener } from "./persistence";

const preloadedState = loadPersistedState();

export const store = configureStore({
  reducer: {
    todos: todosReducer,
    settings: settingsReducer,
  },
  // Omitted entirely when there is nothing stored, so each reducer falls back to
  // its own initial state rather than being handed `undefined`.
  ...(preloadedState ? { preloadedState } : {}),
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(persistenceListener.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
