import { describeDuration, formatDuration } from "../../utils/duration";
import type { DayMeasure } from "../../features/todos/types";
import styles from "./CapacityBar.module.css";

interface CapacityBarProps {
  day: DayMeasure;
  label: string;
}

/**
 * Shows a day's committed time against its capacity.
 *
 * The bar is scaled to whichever is larger — capacity, or the work actually
 * booked — so an overbooked day visibly spills past the capacity marker instead
 * of silently pinning at 100% like a normal progress bar would.
 */
export function CapacityBar({ day, label }: CapacityBarProps) {
  const { completedMinutes, remainingMinutes, plannedMinutes, capacityMinutes, overBookedMinutes } =
    day;

  const scale = Math.max(capacityMinutes, plannedMinutes) || 1;
  const toPercent = (minutes: number) => `${(minutes / scale) * 100}%`;

  const isOverBooked = overBookedMinutes > 0;
  // Outstanding work that still fits inside what the day has left after the
  // completed work is accounted for.
  const remainingWithinCapacity = Math.min(
    remainingMinutes,
    Math.max(0, capacityMinutes - completedMinutes),
  );
  /*
   * The rest of the outstanding work, i.e. whatever didn't fit above.
   *
   * Using `remainingMinutes - remainingWithinCapacity` here, rather than
   * `overBookedMinutes` directly, keeps the three segments summing to exactly
   * `plannedMinutes` even when completed work alone already exceeds capacity —
   * `overBookedMinutes` would double-count that portion, pushing the bar past
   * 100% of its track.
   */
  const overflowMinutes = remainingMinutes - remainingWithinCapacity;

  return (
    <div
      className={styles.track}
      role="img"
      aria-label={
        isOverBooked
          ? `${label}: ${describeDuration(plannedMinutes)} planned against ${describeDuration(capacityMinutes)} capacity, over by ${describeDuration(overBookedMinutes)}`
          : `${label}: ${describeDuration(plannedMinutes)} planned against ${describeDuration(capacityMinutes)} capacity`
      }
      title={`${formatDuration(plannedMinutes)} planned of ${formatDuration(capacityMinutes)}`}
    >
      <div className={styles.done} style={{ inlineSize: toPercent(completedMinutes) }} />
      <div className={styles.planned} style={{ inlineSize: toPercent(remainingWithinCapacity) }} />
      {isOverBooked && (
        <div className={styles.over} style={{ inlineSize: toPercent(overflowMinutes) }} />
      )}
      {/* Marks where capacity runs out, so the overspill has a reference point. */}
      {isOverBooked && (
        <div
          className={styles.capacityMark}
          style={{ insetInlineStart: toPercent(capacityMinutes) }}
        />
      )}
    </div>
  );
}
