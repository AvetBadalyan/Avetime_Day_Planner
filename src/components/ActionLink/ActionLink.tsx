import { Link } from "react-router-dom";
import type { LinkProps } from "react-router-dom";
import { classNames } from "../../utils/classNames";
import styles from "./ActionLink.module.css";

/**
 * A router link styled as a primary action.
 *
 * A real anchor rather than a Button with a Link inside it: nesting an
 * interactive element in a <button> is invalid markup, and navigation should
 * keep anchor behaviour (middle-click, open in new tab, copy address).
 */
export function ActionLink({ className, ...rest }: LinkProps) {
  return <Link className={classNames(styles.actionLink, className)} {...rest} />;
}
