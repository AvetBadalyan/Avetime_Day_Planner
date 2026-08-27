import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { classNames } from "../../utils/classNames";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

// CSS Module keys are typed `string | undefined` under noUncheckedIndexedAccess;
// classNames() filters the blanks out.
const variantClass: Record<Variant, string | undefined> = {
  primary: styles.primary,
  secondary: styles.secondary,
  ghost: styles.ghost,
  danger: styles.danger,
};

const sizeClass: Record<Size, string | undefined> = {
  sm: styles.sm,
  md: styles.md,
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Renders as a square control; requires `aria-label` for its accessible name. */
  iconOnly?: boolean;
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = "secondary",
  size = "md",
  iconOnly = false,
  className,
  /*
   * Defaulted explicitly. An unset `type` inside a <form> is `submit`, which is
   * how a plain action button ends up submitting the form as a side effect.
   */
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classNames(
        styles.button,
        variantClass[variant],
        sizeClass[size],
        iconOnly && styles.iconOnly,
        className,
      )}
      {...rest}
    />
  );
}
