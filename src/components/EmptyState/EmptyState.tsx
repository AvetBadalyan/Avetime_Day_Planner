import type { ElementType, ReactNode } from "react";
import styles from "./EmptyState.module.css";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  /**
   * Renders the title as the given element. Defaults to `p` because EmptyState
   * is often nested inside a page that already has an `h1`. Pass `"h1"` on
   * pages where this is the only heading (404, error boundary, invalid date).
   */
  as?: ElementType;
}

export function EmptyState({ title, description, action, as: TitleTag = "p" }: EmptyStateProps) {
  return (
    <div className={styles.wrapper}>
      <TitleTag className={styles.title}>{title}</TitleTag>
      <p className={styles.description}>{description}</p>
      {action}
    </div>
  );
}
