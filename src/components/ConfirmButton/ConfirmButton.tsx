import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { Button } from "../Button/Button";
import { XIcon } from "../icons";
import styles from "./ConfirmButton.module.css";

const DISARM_AFTER_MS = 5000;

interface ConfirmButtonProps {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  size?: "sm" | "md";
  /**
   * When given, the idle state is this icon alone, named by `label`. Keeps a
   * repeated per-row destructive action from shouting on a list page; the armed
   * state always spells the consequence out in words.
   */
  icon?: ReactNode;
}

/**
 * Two-step trigger for destructive actions.
 *
 * Preferred over `window.confirm`, which blocks the main thread, cannot be
 * styled, and is suppressed outright in some embedded browsers — meaning the
 * action would silently proceed there.
 */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  size = "sm",
  icon,
}: ConfirmButtonProps) {
  const [isArmed, setIsArmed] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // Disarm on a timer so a forgotten click cannot be completed much later.
  useEffect(() => {
    if (!isArmed) return;
    confirmRef.current?.focus();
    const timer = window.setTimeout(() => setIsArmed(false), DISARM_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [isArmed]);

  if (!isArmed) {
    return icon ? (
      <Button
        variant="ghost"
        size={size}
        iconOnly
        aria-label={label}
        title={label}
        className={styles.quietDestructive}
        onClick={() => setIsArmed(true)}
      >
        {icon}
      </Button>
    ) : (
      <Button variant="danger" size={size} onClick={() => setIsArmed(true)}>
        {label}
      </Button>
    );
  }

  /*
   * Escape is handled on the buttons themselves rather than on a wrapper
   * element. A key handler on a plain <span> is unreachable for keyboard users,
   * since the span never receives focus — and one of these two buttons always
   * holds it while the control is armed.
   */
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setIsArmed(false);
    }
  }

  return (
    <span className={styles.group} role="group" aria-label={label}>
      <Button
        ref={confirmRef}
        variant="danger"
        size={size}
        className={styles.confirm}
        onKeyDown={handleKeyDown}
        onClick={() => {
          setIsArmed(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </Button>
      <Button
        variant="ghost"
        size={size}
        iconOnly
        aria-label={`Cancel — keep ${label.toLowerCase()}`}
        onKeyDown={handleKeyDown}
        onClick={() => setIsArmed(false)}
      >
        <XIcon />
      </Button>
    </span>
  );
}
