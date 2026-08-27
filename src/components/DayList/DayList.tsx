import { Link } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks";
import { allClearedForDate } from "../../features/todos/todosSlice";
import type { DaySummary } from "../../features/todos/types";
import { formatDateLong, isPast, relativeDayLabel } from "../../utils/date";
import { describeDuration, formatDuration } from "../../utils/duration";
import { Badge } from "../Badge/Badge";
import { CapacityBar } from "../CapacityBar/CapacityBar";
import { ConfirmButton } from "../ConfirmButton/ConfirmButton";
import { ChevronRightIcon, TrashIcon } from "../icons";
import { classNames } from "../../utils/classNames";
import styles from "./DayList.module.css";

interface DayListProps {
  days: readonly DaySummary[];
}

export function DayList({ days }: DayListProps) {
  const dispatch = useAppDispatch();

  return (
    <ul className={styles.list} aria-label="Days with tasks">
      {days.map((day) => {
        const dayName = formatDateLong(day.date);
        const relative = relativeDayLabel(day.date);
        const isOverBooked = day.overBookedMinutes > 0;
        const isOverdue =
          !relative && !isOverBooked && isPast(day.date) && day.completed < day.total;

        return (
          <li key={day.date} className={classNames("card", styles.dayCard)}>
            <div className={styles.main}>
              <Link
                to={`/day/${day.date}`}
                className={styles.link}
                aria-label={
                  isOverBooked
                    ? `Open ${dayName} — ${day.completed} of ${day.total} done, over capacity by ${describeDuration(day.overBookedMinutes)}`
                    : `Open ${dayName} — ${day.completed} of ${day.total} done, ${describeDuration(day.plannedMinutes)} planned`
                }
              >
                <span className={styles.heading}>
                  <span className={styles.date}>{dayName}</span>
                  {relative && <Badge>{relative}</Badge>}
                  {isOverBooked && (
                    <Badge tone="danger" className="tabular">
                      over by {formatDuration(day.overBookedMinutes)}
                    </Badge>
                  )}
                  {isOverdue && <Badge tone="danger">Overdue</Badge>}
                </span>
                <span className={styles.meta}>
                  <span className={classNames(styles.count, "tabular")}>
                    {formatDuration(day.plannedMinutes)} / {formatDuration(day.capacityMinutes)} ·{" "}
                    {day.completed}/{day.total}
                  </span>
                  <ChevronRightIcon className={styles.chevron} />
                </span>
              </Link>
              <CapacityBar day={day} label={dayName} />
            </div>
            <div className={styles.aside}>
              <ConfirmButton
                label="Delete day"
                confirmLabel="Delete day?"
                icon={<TrashIcon />}
                onConfirm={() => dispatch(allClearedForDate(day.date))}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
