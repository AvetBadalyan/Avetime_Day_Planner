import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store";

/**
 * Pre-typed replacements for the raw react-redux hooks, so no component has to
 * annotate `RootState` or cast the dispatch to reach thunks.
 */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
