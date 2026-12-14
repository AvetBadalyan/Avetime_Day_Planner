import { Link, useParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { allClearedForDate, completedClearedForDate } from "../features/todos/todosSlice";
import {
  SEARCH_HORIZON_DAYS,
  selectDayMeasure,
  selectFirstDayWithRoom,
  selectTasksForDate,
} from "../features/todos/selectors";
import { formatDateLong, formatDateShort, isValidISODate, relativeDayLabel } from "../utils/date";
import { formatDuration } from "../utils/duration";
import { ActionLink } from "../components/ActionLink/ActionLink";
import { Badge } from "../components/Badge/Badge";
import { Button } from "../components/Button/Button";
import { Callout } from "../components/Callout/Callout";
import { CapacityBar } from "../components/CapacityBar/CapacityBar";
import { ConfirmButton } from "../components/ConfirmButton/ConfirmButton";
import { EmptyState } from "../components/EmptyState/EmptyState";
import { QuickAddForm } from "../components/QuickAddForm/QuickAddForm";
import { TaskItem } from "../components/TaskItem/TaskItem";
import { ChevronLeftIcon } from "../components/icons";
import { classNames } from "../utils/classNames";
import styles from "./DayPage.module.css";

export function DayPage() {
  const { date = "" } = useParams<{ date: string }>();

  /*
   * Hooks run unconditionally, before the validity branch below.
   *
   * They are safe to call with a bogus param: the selectors look the date up in
   * a map and fall back to a shared empty array, so an unknown or malformed day
   * yields an empty list instead of the `undefined.filter` crash that the old
   * version hit on any deep link or page refresh.
   */
  const tasks = useAppSelector((state) => selectTasksForDate(state, date));
  const day = useAppSelector((state) => selectDayMeasure(state, date));
  const suggestedDate = useAppSelector((state) =>
    day.overBookedMinutes > 0 ? selectFirstDayWithRoom(state, date, day.overBookedMinutes) : null,
  );
  const dispatch = useAppDispatch();

  if (!isValidISODate(date)) {
    return (
      <div className={styles.stack}>
        <BackLink />
        <EmptyState
          as="h1"
          title="That is not a valid date"
          description={`“${date}” is not a calendar day in YYYY-MM-DD form. Pick a day from the list instead.`}
          action={<ActionLink to="/">Back to all days</ActionLink>}
        />
      </div>
    );
  }

  const relative = relativeDayLabel(date);
  const dayName = formatDateLong(date);

  return (
    <div className={styles.stack}>
      <BackLink />

      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{dayName}</h1>
          {relative && <Badge>{relative}</Badge>}
        </div>
        <p className={classNames(styles.count, "tabular")} aria-live="polite">
          {day.total === 0
            ? "Nothing booked"
            : `${formatDuration(day.plannedMinutes)} planned of ${formatDuration(day.capacityMinutes)} · ${day.completed} of ${day.total} done`}
        </p>
        <CapacityBar day={day} label={dayName} />
      </header>

      {day.overBookedMinutes > 0 && (
        <Callout
          title={
            <>
              Overbooked by <span className="tabular">{formatDuration(day.overBookedMinutes)}</span>
            </>
          }
        >
          {suggestedDate ? (
            <>
              This day holds {formatDuration(day.capacityMinutes)}.{" "}
              <Link to={`/day/${suggestedDate}`}>{formatDateShort(suggestedDate)}</Link> has room for
              the overflow.
            </>
          ) : (
            <>
              This day holds {formatDuration(day.capacityMinutes)}, and no day in the next{" "}
              {Math.round(SEARCH_HORIZON_DAYS / 7)} weeks has room to take the overflow. Something
              needs to be dropped or shortened.
            </>
          )}
        </Callout>
      )}

      <div className="card">
        <QuickAddForm defaultDate={date} />
      </div>

      {tasks.length === 0 ? (
        <EmptyState title="This day is clear" description="Add a task above to get started." />
      ) : (
        <ul className={classNames("card", styles.taskList)} aria-label={`Tasks for ${dayName}`}>
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </ul>
      )}

      {tasks.length > 0 && (
        <div className={styles.actions}>
          <Button
            size="sm"
            disabled={day.completed === 0}
            onClick={() => dispatch(completedClearedForDate(date))}
          >
            Clear completed
          </Button>
          <ConfirmButton
            label="Delete all"
            confirmLabel="Delete all tasks?"
            onConfirm={() => dispatch(allClearedForDate(date))}
          />
        </div>
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/" className={styles.back}>
      <ChevronLeftIcon />
      All days
    </Link>
  );
}
