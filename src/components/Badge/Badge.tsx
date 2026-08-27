import type { ReactNode } from "react";
import { classNames } from "../../utils/classNames";
import styles from "./Badge.module.css";

interface BadgeProps {
  children: ReactNode;
  /** `danger` marks something the user should act on, such as an overbooked day. */
  tone?: "accent" | "danger";
  className?: string;
}

export function Badge({ children, tone = "accent", className }: BadgeProps) {
  return (
    <span className={classNames(styles.badge, tone === "danger" && styles.danger, className)}>
      {children}
    </span>
  );
}
