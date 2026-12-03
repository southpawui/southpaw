# Checkbox — Change Log

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **`warning`** (its own prop, else the Field.Root's) gives an amber border and sets `data-warning`.
  - It outranks `valid`: no success border or check.
  - Invalid outranks it on the border.
  - A disabled or read-only control shows none.
- The message is Field.Warning.
- **Checked or not, the warning is the border only.** The fill stays accent: an amber fill would put the white check on light amber (`#fcd34d`) in dark mode.
- **A group's disabled** (`data-[disabled]`) clears it.
- **Stories:** States and Themes gain a warning entry.
- **Tests:** in `lib/field-warning.test.tsx`.
- **Sign-off:** 3 tests in `Checkbox.test.tsx` ("Checkbox warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-11-28 — Returns to its default on form reset (GEO-979)

After a form reset, an uncontrolled Checkbox kept its ticked state while FormData no longer submitted it. A controlled one that the app (or the user) changed after mount kept showing the new value, but dropped out of FormData.

- **Cause:** Base UI 1.9 keeps the value in React state behind a hidden input, and has no reset hook (no `reset` listener anywhere in its source). A form reset (`form.reset()`, `<button type="reset">`, or React 19's automatic reset after a successful `action`) reset the hidden input but not that state. Upstream: mui/base-ui#6206 and #1346, both open.
- **Fix:** the new shared `lib/use-form-reset.ts` (`useFormResetKey`; `mergeRefs` now lives in `lib/merge-refs.ts`) listens for the enclosing form's `reset` event. If the event isn't cancelled, it bumps a `key` on the Base UI root, which remounts it.
  - An uncontrolled control starts again from its default, like a native one.
  - A controlled one re-renders its hidden input from the app's value.
  - Remounting, rather than lifting the state into the wrapper, keeps Base UI in charge (for example, a Checkbox inside a CheckboxGroup gets its state from the group).
- **Tests:** uncontrolled (shown state and FormData), controlled (shown state and FormData after a change made after mount), and a cancelled reset changes nothing. All but the cancelled-reset test fail on the previous code.
- **Focus is kept** (found in coordinator review): the remount replaced the focused node, so focus fell to `<body>`. The worst case is React 19 resetting an `action` form after Enter submits it, which left keyboard and screen-reader users with no place in the page. Just before the remount, `useFormResetKey` now records where focus was inside the control, as a path of child indices from the root. After the remount it focuses the same node in the new tree with `preventScroll`. It never takes focus that was elsewhere. `:focus-visible` behaves as before: a ring after keyboard use, none after a click.
  - Tests: a focused Checkbox is still focused after a reset, and focus on the Reset button stays there. The first fails without the fix.
- **Sign-off:** with Base UI's `form` prop, a Checkbox outside its form, tied to it by id, now resets too (the same for Switch, RadioGroup, NumberField and Slider). Test added; it fails without the fix. See packages/ui/LOG.md.
- **Checked in Chromium** (Form › Reset): ticked, then Reset, gives `aria-checked="false"`, a transparent background and no `terms` in FormData, as at load.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `Checkbox.parts.tsx` (`"use client"`, one named export per part). `Checkbox.tsx` is now a server-safe entry that rebuilds the `Checkbox` namespace and re-exports its types and helpers, so `<Checkbox.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-07

### Initial styling (Phase 1) — f00b5c1

Styled Checkbox with token system.

## 2026-11-08

### Full enhancement (GEO-901) — 41649a3

**Phosphor Check/Minus icons**: Replaced inline SVG with Phosphor icons. Why: consistency — all icons come from one library. The inline SVG was a Radix pattern we inherited; Phosphor is our chosen icon set.

**Auto-render Indicator**: Root renders `<Indicator />` by default if no children passed. Why: reduces boilerplate — every checkbox needs an indicator, so make it automatic. Consumer can still pass custom children to override.

**`valid` prop (green fill)**: Green background when checked. Why: matches Input/Textarea valid state pattern for consistency.

**`data-[invalid]` border**: Red border from Field context. Why: Field.Root sets `data-invalid` on its children; checkbox needs to respond to it visually.

**Disabled opacity on label wrapper**: Uses `has-[[data-disabled]]` on the wrapping label, not on the checkbox itself. Why: when the checkbox has a label, both the checkbox AND the label text should fade. If opacity is only on the checkbox, the label looks interactive when it's not.

### Considered and rejected

**`label` prop on Checkbox.Root**: Initially built this — checkbox renders its own label text. User tested it and decided labels should stay in the Field system. Why: consistency with how all other controls work. The checkbox is just the control; Field.Label handles the text. This matches shadcn's approach where label is always a separate component.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Error message shown in stories (GEO-957, GEO-970 Part A)

- Themes story: the invalid checkbox now shows its message ("Select to confirm you agree"). Before, it had `Field.Root invalid` and no Field.Error.
- `pnpm verify` passes all checks.
