# Switch — Change Log

## 2026-11-29 — A state-function className is kept (GEO-958)

Base UI types `className` as `string | (state) => string`. `cn()` drops a function without a word, because clsx ignores it and TypeScript accepts it (clsx's `ClassValue` includes `Record<string, any>`).

- **Thumb** merged `className` with `cn()` (Root was fixed earlier). It now uses `mergeClassName`, so a function gets the Thumb's state (`checked`…).
- **Test:** `<Switch.Thumb className={fn} />` is called with `{ checked: true }`, and its class and `rounded-full` are both on the thumb. It fails on the previous code.

## 2026-11-28 — Returns to its default on form reset (GEO-979)

The same bug and fix as Checkbox.

- **Cause:** Base UI 1.9 keeps the value in React state behind a hidden input, and has no reset hook (no `reset` listener anywhere in its source). A form reset (`form.reset()`, `<button type="reset">`, or React 19's automatic reset after a successful `action`) reset the hidden input but not that state. Upstream: mui/base-ui#6206 and #1346, both open.
- **Fix:** the new shared `lib/use-form-reset.ts` (`useFormResetKey`; `mergeRefs` now lives in `lib/merge-refs.ts`) listens for the enclosing form's `reset` event. If the event isn't cancelled, it bumps a `key` on the Base UI root, which remounts it.
  - An uncontrolled control starts again from its default, like a native one.
  - A controlled one re-renders its hidden input from the app's value.
  - Remounting, rather than lifting the state into the wrapper, keeps Base UI in charge (for example, a Checkbox inside a CheckboxGroup gets its state from the group).
- **Tests:** uncontrolled and controlled (a change after mount). Both fail on the previous code.
- **Focus is kept** (found in coordinator review): the remount replaced the focused node, so focus fell to `<body>`. The worst case is React 19 resetting an `action` form after Enter submits it, which left keyboard and screen-reader users with no place in the page. Just before the remount, `useFormResetKey` now records where focus was inside the control, as a path of child indices from the root. After the remount it focuses the same node in the new tree with `preventScroll`. It never takes focus that was elsewhere. `:focus-visible` behaves as before: a ring after keyboard use, none after a click.
  - Test: a focused Switch is still focused after a reset. It fails without the fix.
- **Checked in Chromium** (Form › Reset): switched off, then Reset, gives `aria-checked="true"`, the accent background and `alerts=on` in FormData.
- **Verify:** passes. WithLabels reports label-content-name-mismatch (inconclusive, 3 nodes): the on/off text drawn inside the switch differs from its `aria-label` (WCAG 2.5.3). It's identical with the previous Switch, so it isn't from this fix. It wasn't recorded before; flagged for a follow-up.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `Switch.parts.tsx` (`"use client"`, one named export per part). `Switch.tsx` is now a server-safe entry that rebuilds the `Switch` namespace and re-exports its types and helpers, so `<Switch.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-09 — Full enhancement

### What changed

- Auto-render Thumb inside Root (no need to pass as children)
- Added `valid` prop — green track when checked (matches Input/Textarea/Select/Checkbox pattern)
- Added `data-[invalid]` error ring from Field context
- Added `onLabel`/`offLabel` props — text inside the track (e.g. "On"/"Off", "Yes"/"No")
- Added `checkedIcon`/`uncheckedIcon` props — icon inside the thumb with opacity crossfade
- Track widens from 44px to 56px when labels present to fit text comfortably
- Thumb grows from 20px to 22px when labels or icons present
- Fixed thumb asymmetry — checked position calculated as `track - thumb - offset` (was using `translate-x-5` which was 2px short)
- Added `motion-reduce:transition-none` on Thumb (reduced motion support)
- Field.Group `direction="row"` changed from `items-start` to `items-center` (fixes alignment for Switch, Checkbox, Radio)
- Field.Group gap now uses `--sp-control-gap` for density-responsiveness (was fixed `gap-2`)
- 7 unit tests, 6 stories (Default, States, WithLabels, WithIcons, Density, Themes), 0 a11y violations

### Why

- **On/Off text labels**: GOV.UK and Carbon both implement this — provides non-colour state indication for users who can't distinguish colour (WCAG). Only 2/8 competitors have it, but it's an accessibility win.
- **Thumb icons**: Material Design 3, MUI, and Mantine all support icons inside the thumb. Common use case is check/X for state clarity, or sun/moon for dark mode toggle.
- **Thumb asymmetry fix**: The off-state had 2px padding on the left, but the on-state had 4px on the right. Now both sides have equal 2px padding.
- **items-center on Field.Group**: Switch is 24px tall, label text is 20px. `items-start` caused the label to sit 2px higher than the switch centre. `items-center` aligns them properly. This also improves Checkbox and Radio alignment.
- **--sp-control-gap**: Density should affect spacing between control and label, not just the control size. Compact=6px, Default=8px, Comfortable=12px.

### Considered and rejected

- **On/Off text as default** — Apple HIG explicitly recommends against text inside the switch. Material Design also advises against it. Made it opt-in via props.
- **Horizontal orientation** — Removed from RadioGroup; not adding to Switch either. Only 2/8 competitors have it.
- **Size variants (xs-xl)** — Mantine and MUI have these. Decided density handles sizing better — one system, not two competing sizing mechanisms.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Error message shown in stories (GEO-957, GEO-970 Part A)

- Themes story: the invalid switch now shows "Turn this on to continue". Before, it had no Field.Error.
- `pnpm verify` passes all checks.
