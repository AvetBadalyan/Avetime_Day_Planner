/**
 * Joins CSS class names together, dropping any that are falsy.
 *
 * It exists so a conditional class can be written inline:
 *
 *     classNames(styles.item, task.isCompleted && styles.completed)
 *
 * When `isCompleted` is false that argument evaluates to `false`, which is
 * filtered out instead of reaching the DOM as the literal string "false" — which
 * is what a plain template literal would produce. The `undefined` case covers
 * CSS Module lookups, typed as possibly-undefined under `noUncheckedIndexedAccess`.
 *
 * This is the same job the `clsx` package does; it is one line here, so the
 * dependency is not worth taking.
 */
export function classNames(...values: (string | false | null | undefined)[]): string {
  return values.filter((value): value is string => Boolean(value)).join(" ");
}
