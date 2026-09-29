# Avetime — Day Planner

A day planner that knows how much actually fits. Type
`design review 90m next tuesday` and it becomes a task on the right day with the
right estimate — then the app tells you whether that day is still possible.

Most task apps happily let you promise yourself fourteen hours of work in an
eight-hour day. This one does the arithmetic while you are planning, not at 6pm.

**Live:** https://avetime-day-planner.vercel.app/

| Quick add, with a live parse preview     |
| :--------------------------------------- |
| ![Quick add](./screenshots/quickadd.png) |

|                    Light                     |                    Dark                    |
| :------------------------------------------: | :----------------------------------------: |
| ![Home, light](./screenshots/home-light.png) | ![Home, dark](./screenshots/home-dark.png) |

|           Day view, overbooked           |                                  Mobile                                  |
| :--------------------------------------: | :----------------------------------------------------------------------: |
| ![Day view](./screenshots/day-light.png) | <img src="./screenshots/mobile.png" width="260" alt="Mobile day view" /> |

## About this repo

The first version was a plain todo list, written in 2022 as a Redux Toolkit
exercise early in my career. In 2026 I rebuilt it rather than deleting it, and
then gave it a reason to exist: capacity planning and a natural-language parser.
The git history shows all three stages, which is the point.

What the rebuild fixed, and why, is in
[Rebuild notes](#rebuild-notes-2022--2026).

## Features

- **Plain-language quick add** — a length and a day can appear anywhere in the
  text, in any order
- **Live parse preview** that names the day it resolved, the estimate it read,
  and the text each came from, before anything is committed
- **Day capacity** — set how long your day is; every day is measured against it
- **Overbooking warnings** on the day itself and across the whole plan, with the
  exact overflow
- **A suggested day** that has room to absorb the overflow
- Per-task estimates, editable inline
- Rename in place (`Enter` saves, `Escape` discards), toggle, delete, clear
  completed
- Light / dark / follow-the-system theming, with no flash of the wrong theme on
  load
- Fully keyboard operable and screen-reader labelled
- Saves to `localStorage`, migrating data written by the pre-estimates version

## How the quick add works

[`parseQuickAdd`](./src/features/quickAdd/parseQuickAdd.ts) is a pure function:
text in, task out. It takes `today` as a parameter rather than reading the
clock, so its output is reproducible.

It scans for a duration and a date, records the character span each one
occupied, then cuts those spans out to leave the title. Patterns are ordered
most-specific-first, so `1h30m` is matched before a bare `1h` and `next friday`
before `friday`.

| Typed                            | Title         | Day                 | Estimate      |
| -------------------------------- | ------------- | ------------------- | ------------- |
| `design review 90m next tuesday` | design review | following Tuesday   | 1h 30m        |
| `yoga 1.5h`                      | yoga          | today               | 1h 30m        |
| `water plants in 3 days`         | water plants  | +3 days             | 30m (default) |
| `retro in 2 weeks 2 hours`       | retro         | +14 days            | 2h            |
| `review 1 jan`                   | review        | 1 Jan **next** year | 30m           |
| `buy milk`                       | buy milk      | today               | 30m           |
| `tomorrow`                       | tomorrow      | today               | 30m           |

Understood: `today`, `tonight`, `tomorrow`, `yesterday`, `day after tomorrow`,
`next week`, weekday names (`fri`, `friday`), `next <weekday>`, `in N days`,
`in N weeks`, `27 aug`, `aug 27`, `2026-09-15`. Durations: `45m`, `90 minutes`,
`2h`, `2 hours`, `1h30`, `1h 30m`, `1.5h`.

Decisions worth knowing about:

- **The date is searched with the duration blanked out**, so `2h` cannot be
  re-read as a day number. The span is replaced with spaces rather than removed,
  so indices still line up with the original.
- **A bare `1 jan` that has already passed resolves to next year**, because a
  task is far likelier to be upcoming than eleven months stale.
- **`next friday` always lands in the following week**, even when today is
  Friday.
- **If the recognised parts were the whole input, the text is taken literally.**
  Typing just `tomorrow` gives a task _called_ "tomorrow", not a nameless one.
- **Known limitation:** a day name in ordinary prose is still consumed.
  `email about monday meeting` files the task on Monday and titles it "email
  about meeting". Every parser of this kind has this problem; the live preview
  is what makes it survivable.

## The capacity model

A day is overbooked when **everything planned on it** exceeds capacity — not
just what is left to do.

Completed work has already spent part of the day. Given a 6h capacity, 2h 45m
done and 5h still outstanding, the day is over by 1h 45m: the finished work
consumed 2h 45m, leaving 3h 15m for five hours of work. Measuring only the
outstanding work would have called that day fine.

```
overBookedMinutes = max(0, completedMinutes + remainingMinutes - capacityMinutes)
```

[`CapacityBar`](./src/components/CapacityBar/CapacityBar.tsx) draws exactly that
quantity, scaled to whichever is larger — capacity or what is booked — so an
overbooked day visibly spills past a capacity marker instead of silently pinning
at 100% the way a normal progress bar would.

## Stack

|          |                                                                                 |
| -------- | ------------------------------------------------------------------------------- |
| UI       | React 19, React Router 7 (data router)                                          |
| State    | Redux Toolkit 2 (`createEntityAdapter`, listener middleware)                    |
| Language | TypeScript 5.9, `strict` + `noUncheckedIndexedAccess`                           |
| Build    | Vite 8                                                                          |
| Lint     | ESLint 9 flat config, type-aware `typescript-eslint`, `jsx-a11y`, `react-hooks` |
| Styling  | CSS Modules over a design-token layer, 62.5% rem base. No UI framework.         |

Five runtime dependencies. No date library — the parser and all formatting are
built on `Intl` and `Date`.

## Getting started

```bash
npm install
npm run dev
```

| Script              | Purpose                                     |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Vite dev server                             |
| `npm run build`     | Typecheck, then production build to `dist/` |
| `npm run preview`   | Serve the built output                      |
| `npm run lint`      | ESLint                                      |
| `npm run typecheck` | `tsc --noEmit`                              |
| `npm run verify`    | Lint + build (the build already typechecks) |

## Architecture

```
src/
  app/          store, typed hooks, persistence
  features/
    todos/      slice, selectors, capacity maths, types
    quickAdd/   the natural-language parser
    settings/   daily capacity
    theme/      theme preference hook
  components/   presentational + connected components, one folder each
  pages/        route-level screens
  styles/       design tokens, global reset
  utils/        date, duration and class-name helpers
```

**Tasks are stored flat, not nested by date.** The original shape was
`{ [date]: Task[] }`, so every reader had to remember that an unknown date
yields `undefined`. `createEntityAdapter` keeps a flat collection keyed by id
and the date grouping is derived in a memoized selector, so there is no
`undefined` hole to forget about. `selectTasksForDate` returns a shared frozen
empty array for unknown days — a fresh `[]` would be a new reference every call
and would re-render subscribers forever.

**Transient UI state stays out of Redux.** Whether a row is being edited, and
the draft text while editing, live in that row's component. Only the task domain
and the capacity setting are in the store.

**Persistence is a listener middleware, debounced**, writing to a versioned
storage key. Reads are validated field by field, because anything in
`localStorage` is untrusted input — a stored capacity or estimate outside its
valid range is clamped rather than trusted. `estimateMinutes` is treated as
optional on read, so tasks saved by the version before estimates existed are
migrated with a default rather than discarded.

**Theming resolves to a concrete value in JS.** `data-theme` on `<html>` is
always `light` or `dark`, never `system`, so the dark palette is declared once
in CSS instead of being duplicated for `prefers-color-scheme`. A tiny inline
script in `index.html` sets it before first paint.

## Responsive design

Mobile first. Every `@media` is `min-width`, so the base rules are the phone
layout and wider screens layer on top. Breakpoints are documented at the top of
[`src/styles/tokens.css`](./src/styles/tokens.css) and chosen from where the
content stops fitting, not from device names.

Sizes are in `rem` on a 62.5% root, so `1rem` is 10px and `2.4rem` reads as 24px
at a glance. Only hairlines, radii and a couple of decorative dimensions stay in
`px`, since those should not scale with text. One subtlety worth knowing: inside
a media condition `rem` resolves against the _initial_ root font size and
ignores the 62.5% rule, so the `34rem` breakpoint is 544px while `3.4rem` in a
declaration is 34px. That is per spec, and it is what keeps breakpoints tracking
the reader's own font-size setting rather than ours.

Touch adaptation keys off `(pointer: coarse)` and `(hover: hover)` rather than
viewport width, because a narrow window on a desktop still has a precise cursor
and a large tablet still has fingers. Checkboxes are 18px for a mouse and 24px
on touch, meeting the WCAG 2.5.8 minimum where it matters; row actions fade in
on hover for precise pointers and are permanently visible on touch.

Verified from 320px to 1440px: no horizontal overflow and nothing escaping the
viewport on any page.

## Accessibility

Every control has an accessible name, including the icon-only ones. The parse
preview and the overbooking warnings are `aria-live` regions. The capacity bar
is an `img` role with a spelled-out label
(`3 hours planned against 6 hours capacity, over by 45 minutes`) rather than
letting a screen reader read `1h 30m` as letters. Focus is managed on entering
edit mode and on arming a destructive action. Form errors use `role="alert"` and
`aria-describedby`, and `prefers-reduced-motion` zeroes out transitions.

## Rebuild notes (2022 → 2026)

Bugs the original had, and what replaced them:

- **Deep links and refreshes crashed.** `SingleTask` read
  `store.homeSlice[date].filter(...)`; state was in-memory only, so any direct
  navigation to a day — or an F5 on one — hit `undefined.filter` and produced a
  blank white page. State is now normalized, persisted, and selector-guarded.
- **Every add dispatched twice.** The submit button carried an `onClick` _and_
  the form an `onSubmit`. It was masked only by the first handler clearing the
  input, so the second dispatch was swallowed by a falsy-title guard. Buttons
  now default to `type="button"` and only the form submits.
- **`/:oneDay` was mounted at the root**, so every unmatched path resolved to a
  day page. Days moved to `/day/:date`; old links still redirect.
- **Invalid dates were accepted.** `2026-02-31` was treated as a real day. Dates
  are validated by round-trip, and parsed at local midnight so the calendar day
  never shifts by timezone.
- **`Math.random()` generated ids.** Now `nanoid`, produced in a `prepare`
  callback so reducers stay pure.
- **Edit mode mutated the DOM.** `ref.current.readOnly` was the source of truth
  while `isInEditMode` was _also_ in the store — duplicated state. Editing is
  now controlled component state.
- **Three exported actions did not exist** (`initData`, `removeDate`, `addTask`)
  and were silently `undefined`.
- **`react-router-dom` was in `devDependencies`**, so a production-only install
  broke the build.
- **A 2.0 MB 4K background JPEG** shipped in the bundle, plus a Firebase SDK
  loaded from a CDN on every page load that used no Firebase products. Both
  gone; the background is now CSS.

Also replaced: Create React App (unmaintained, and the source of every
`npm audit` finding) with Vite; untyped JavaScript with strict TypeScript; and
global CSS with tokens and CSS Modules.

## Licence

MIT
