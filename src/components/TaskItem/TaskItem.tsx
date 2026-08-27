import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useAppDispatch } from "../../app/hooks";
import {
  taskDeleted,
  taskEstimateChanged,
  taskTitleEdited,
  taskToggled,
} from "../../features/todos/todosSlice";
import type { Task } from "../../features/todos/types";
import { ESTIMATE_PRESETS_MINUTES, MAX_TITLE_LENGTH } from "../../features/todos/constants";
import { describeDuration, formatDuration, presetsIncluding } from "../../utils/duration";
import { Button } from "../Button/Button";
import { CheckIcon, PencilIcon, TrashIcon, XIcon } from "../icons";
import { classNames } from "../../utils/classNames";
import styles from "./TaskItem.module.css";

interface TaskItemProps {
  task: Task;
}

/**
 * Edit mode is component state, not store state.
 *
 * "Is this row being edited" is transient UI that only this row cares about, so
 * it does not belong in Redux — and keeping the draft local means an abandoned
 * edit costs nothing and needs no rollback action.
 */
export function TaskItem({ task }: TaskItemProps) {
  const dispatch = useAppDispatch();
  const checkboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  useEffect(() => {
    if (!isEditing) return;
    const input = inputRef.current;
    input?.focus();
    input?.select();
  }, [isEditing]);

  function startEditing() {
    setDraft(task.title);
    setIsEditing(true);
  }

  function cancelEditing() {
    setDraft(task.title);
    setIsEditing(false);
  }

  function commitEditing() {
    const trimmed = draft.trim();
    // An emptied field means "never mind", not "delete the name".
    if (trimmed && trimmed !== task.title) {
      dispatch(taskTitleEdited({ id: task.id, title: trimmed }));
    }
    setIsEditing(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitEditing();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEditing();
    }
  }

  const estimateOptions = presetsIncluding(ESTIMATE_PRESETS_MINUTES, task.estimateMinutes);

  return (
    <li className={classNames(styles.item, task.isCompleted && styles.completed)}>
      <input
        id={checkboxId}
        className={styles.checkbox}
        type="checkbox"
        checked={task.isCompleted}
        onChange={() => dispatch(taskToggled(task.id))}
        aria-label={
          task.isCompleted
            ? `Mark “${task.title}” as not done`
            : `Mark “${task.title}” as done`
        }
      />

      {isEditing ? (
        <>
          <input
            ref={inputRef}
            className={styles.editInput}
            type="text"
            value={draft}
            maxLength={MAX_TITLE_LENGTH}
            aria-label={`Edit “${task.title}”`}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <span className={styles.actions}>
            <Button variant="ghost" size="sm" iconOnly aria-label="Save name" onClick={commitEditing}>
              <CheckIcon />
            </Button>
            <Button variant="ghost" size="sm" iconOnly aria-label="Cancel edit" onClick={cancelEditing}>
              <XIcon />
            </Button>
          </span>
        </>
      ) : (
        <>
          <label
            htmlFor={checkboxId}
            className={styles.title}
            onDoubleClick={startEditing}
            title={task.title}
          >
            {task.title}
          </label>

          {/*
            A native select rather than a number field: estimates are guesses, so
            a short list of round durations is quicker than typing, and it comes
            with keyboard and touch behaviour already handled.
          */}
          <select
            className={classNames(styles.estimate, "tabular")}
            value={task.estimateMinutes}
            aria-label={`Estimate for “${task.title}”, currently ${describeDuration(task.estimateMinutes)}`}
            onChange={(event) =>
              dispatch(
                taskEstimateChanged({ id: task.id, estimateMinutes: Number(event.target.value) }),
              )
            }
          >
            {estimateOptions.map((minutes) => (
              <option key={minutes} value={minutes}>
                {formatDuration(minutes)}
              </option>
            ))}
          </select>

          <span className={styles.actions}>
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              aria-label={`Rename “${task.title}”`}
              onClick={startEditing}
            >
              <PencilIcon />
            </Button>
            <Button
              variant="danger"
              size="sm"
              iconOnly
              aria-label={`Delete “${task.title}”`}
              onClick={() => dispatch(taskDeleted(task.id))}
            >
              <TrashIcon />
            </Button>
          </span>
        </>
      )}
    </li>
  );
}
