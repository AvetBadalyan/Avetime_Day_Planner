import { useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { taskAdded } from "../../features/todos/todosSlice";
import { MAX_TITLE_LENGTH } from "../../features/todos/constants";
import { parseQuickAdd } from "../../features/quickAdd/parseQuickAdd";
import { overBookedMinutesFor, selectDayMeasure } from "../../features/todos/selectors";
import { formatDateShort, parseISODate, relativeDayLabel, startOfToday } from "../../utils/date";
import { formatDuration } from "../../utils/duration";
import { Button } from "../Button/Button";
import { PlusIcon } from "../icons";
import { classNames } from "../../utils/classNames";
import styles from "./QuickAddForm.module.css";

const SYNTAX_EXAMPLES = [
  "design review 90m next tuesday",
  "gym 45m tomorrow",
  "taxes 2h friday",
  "renew domain 15m 27 sep",
];

interface QuickAddFormProps {
  /**
   * The day a task lands on when the text names no date. On a day page this is
   * that day, so the route acts as a default rather than a constraint — typing
   * an explicit date still sends the task elsewhere, and the preview says so.
   */
  defaultDate: string;
}

export function QuickAddForm({ defaultDate }: QuickAddFormProps) {
  const dispatch = useAppDispatch();
  const inputRef = useRef<HTMLInputElement>(null);

  const inputId = useId();
  const errorId = useId();
  const helpId = useId();
  const hintId = useId();

  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  /*
   * `startOfToday()` is captured per keystroke rather than per render so the
   * parser stays pure and testable, and a session left open overnight still
   * resolves "tomorrow" against the real current day.
   */
  const parsed = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const result = parseQuickAdd(trimmed, startOfToday());
    // No date in the text means the task belongs to the day being viewed.
    return result.matchedDateText === null ? { ...result, date: defaultDate } : result;
  }, [text, defaultDate]);

  const targetDate = parsed?.date ?? defaultDate;
  const day = useAppSelector((state) => selectDayMeasure(state, targetDate));

  const projectedPlanned = (parsed?.estimateMinutes ?? 0) + day.plannedMinutes;
  const projectedOverBooked = overBookedMinutesFor(projectedPlanned, day.capacityMinutes);
  const willOverBook = parsed !== null && projectedOverBooked > 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!parsed?.title) {
      setError("Type what needs doing.");
      inputRef.current?.focus();
      return;
    }
    if (!parseISODate(parsed.date)) {
      setError("That date could not be read.");
      return;
    }

    dispatch(taskAdded(parsed.title, parsed.date, parsed.estimateMinutes));
    setText("");
    setError(null);
    // Keep the caret in place so several tasks can be added in a row.
    inputRef.current?.focus();
  }

  const relative = relativeDayLabel(targetDate);

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.row}>
        <div className={styles.field}>
          <label className="visuallyHidden" htmlFor={inputId}>
            Task, with an optional time and day
          </label>
          <input
            id={inputId}
            ref={inputRef}
            className={styles.input}
            type="text"
            value={text}
            placeholder="design review 90m next tuesday"
            maxLength={MAX_TITLE_LENGTH}
            autoComplete="off"
            aria-invalid={error !== null}
            aria-describedby={error ? errorId : hintId}
            onChange={(event) => {
              setText(event.target.value);
              if (error) setError(null);
            }}
          />
        </div>
        {/*
          Not `disabled`/`aria-disabled`: submitting with nothing typed still
          does something useful — it focuses the field and explains what is
          missing — so the control must stay genuinely operable, not just
          look inert.
        */}
        <Button type="submit" variant="primary">
          <PlusIcon />
          Add
        </Button>
      </div>

      <p id={hintId} className="visuallyHidden">
        Optionally include a length such as 90m and a day such as tomorrow.
      </p>

      {/*
        The preview is the safety net for typing dates in prose: it states the
        resolved day, the estimate, and whether that day still has room — before
        anything is committed.
      */}
      {parsed && (
        <p className={styles.preview} aria-live="polite">
          <span className={styles.previewTitle}>{parsed.title}</span>
          <span className={styles.chip}>
            {relative ?? formatDateShort(targetDate)}
            {parsed.matchedDateText && (
              <span className={styles.source}>from “{parsed.matchedDateText}”</span>
            )}
          </span>
          <span className={styles.chip}>
            {formatDuration(parsed.estimateMinutes)}
            {parsed.matchedEstimateText && (
              <span className={styles.source}>from “{parsed.matchedEstimateText}”</span>
            )}
          </span>
          <span className={classNames(styles.fit, willOverBook && styles.fitOver, "tabular")}>
            {willOverBook
              ? `over by ${formatDuration(projectedOverBooked)}`
              : `${formatDuration(projectedPlanned)} of ${formatDuration(day.capacityMinutes)}`}
          </span>
        </p>
      )}

      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.help}>
        <button
          type="button"
          className={styles.helpToggle}
          aria-expanded={isHelpOpen}
          aria-controls={helpId}
          onClick={() => setIsHelpOpen((open) => !open)}
        >
          {isHelpOpen ? "Hide examples" : "What can I type?"}
        </button>
        <div id={helpId} hidden={!isHelpOpen} className={styles.helpBody}>
          <p className={styles.helpIntro}>
            A time and a day can go anywhere in the text. Both are optional.
          </p>
          <ul className={styles.examples}>
            {SYNTAX_EXAMPLES.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  className={styles.example}
                  onClick={() => {
                    setText(example);
                    inputRef.current?.focus();
                  }}
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
          <p className={styles.helpIntro}>
            Also understands <code>today</code>, <code>tonight</code>,{" "}
            <code>day after tomorrow</code>, <code>in 3 days</code>, <code>in 2 weeks</code>,{" "}
            <code>2026-09-15</code>, <code>1h30</code> and <code>1.5h</code>.
          </p>
        </div>
      </div>
    </form>
  );
}
