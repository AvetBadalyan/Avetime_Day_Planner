import { useId } from "react";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  dailyCapacityChanged,
  selectDailyCapacityMinutes,
} from "../../features/settings/settingsSlice";
import { CAPACITY_PRESETS_MINUTES } from "../../features/todos/constants";
import { formatDuration, presetsIncluding } from "../../utils/duration";
import styles from "./CapacitySetting.module.css";

export function CapacitySetting() {
  const dispatch = useAppDispatch();
  const capacityMinutes = useAppSelector(selectDailyCapacityMinutes);
  const selectId = useId();

  const options = presetsIncluding(CAPACITY_PRESETS_MINUTES, capacityMinutes);

  return (
    <div className={styles.wrapper}>
      <label className={styles.label} htmlFor={selectId}>
        Day capacity
      </label>
      <select
        id={selectId}
        className={styles.select}
        value={capacityMinutes}
        onChange={(event) => dispatch(dailyCapacityChanged(Number(event.target.value)))}
      >
        {options.map((minutes) => (
          <option key={minutes} value={minutes}>
            {formatDuration(minutes)}
          </option>
        ))}
      </select>
    </div>
  );
}
