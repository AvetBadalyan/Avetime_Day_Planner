import type { ReactNode } from "react";
import styles from "./Callout.module.css";

interface CalloutProps {
  title: ReactNode;
  children: ReactNode;
}

/**
 * A boxed warning. Rendered as an `aside` with a live region, because both uses
 * appear in response to the user's own edits rather than on first paint.
 */
export function Callout({ title, children }: CalloutProps) {
  return (
    <aside className={styles.callout} aria-live="polite">
      <p className={styles.title}>{title}</p>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}
