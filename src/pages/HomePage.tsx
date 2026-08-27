import { useAppSelector } from "../app/hooks";
import {
  selectDaySummaries,
  selectOverallProgress,
  selectOverbookedDays,
} from "../features/todos/selectors";
import { Callout } from "../components/Callout/Callout";
import { CapacitySetting } from "../components/CapacitySetting/CapacitySetting";
import { DayList } from "../components/DayList/DayList";
import { EmptyState } from "../components/EmptyState/EmptyState";
import { QuickAddForm } from "../components/QuickAddForm/QuickAddForm";
import { formatDateShort, todayISO } from "../utils/date";
import { formatDuration } from "../utils/duration";
import { classNames } from "../utils/classNames";
import styles from "./HomePage.module.css";

export function HomePage() {
  const days = useAppSelector(selectDaySummaries);
  const { total, completed } = useAppSelector(selectOverallProgress);
  const overbookedDays = useAppSelector(selectOverbookedDays);

  return (
    <div className={styles.stack}>
      <div className={styles.hero}>
        <h1 className={styles.title}>Plan days that actually fit</h1>
        <p className={styles.subtitle}>
          Give each task a rough length. Every day has a capacity, so you find out a plan is
          impossible while you are making it — not at 6pm.
        </p>
      </div>

      <div className="card">
        <QuickAddForm defaultDate={todayISO()} />
      </div>

      {overbookedDays.length > 0 && (
        <Callout
          title={
            overbookedDays.length === 1
              ? "1 day is overbooked"
              : `${overbookedDays.length} days are overbooked`
          }
        >
          <ul>
            {overbookedDays.map((day) => (
              <li key={day.date}>
                {formatDateShort(day.date)} — over by{" "}
                <span className="tabular">{formatDuration(day.overBookedMinutes)}</span>
              </li>
            ))}
          </ul>
        </Callout>
      )}

      <section className={styles.section} aria-labelledby="days-heading">
        <div className={styles.sectionHeader}>
          <h2 id="days-heading" className={styles.sectionTitle}>
            Days
          </h2>
          <CapacitySetting />
        </div>

        {total > 0 && (
          <p className={classNames(styles.summary, "tabular")} aria-live="polite">
            {completed} of {total} tasks done across {days.length}{" "}
            {days.length === 1 ? "day" : "days"}
          </p>
        )}

        {days.length === 0 ? (
          <EmptyState
            title="Nothing planned yet"
            description="Add your first task above and the day it belongs to will show up here."
          />
        ) : (
          <DayList days={days} />
        )}
      </section>
    </div>
  );
}
