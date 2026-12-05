# RadioGroup — Change Log

## 2026-12-05 — Registers as a group with its Field (GEO-994)

- **Change:** RadioGroup.Root registers a `null` control id with Base UI's labelable provider, as Base UI's CheckboxGroup does. A Field.Label above it no longer renders `for` pointing at an id nothing has. It renders a `<div>` that names the radiogroup through `aria-labelledby`, and clicking it focuses the checked radio (else the first enabled one). See Field/LOG.md.
- **Story:** "Field label or Fieldset legend", with both ways to label the group and when to use which. The Fieldset version renders the group as the fieldset (`render={<RadioGroup.Root />}`), so it's named once.

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **`warning` on RadioGroup.Item** (its own, else the Field.Root's) gives an amber border and sets `data-warning`.
  - It outranks `valid`, and invalid outranks it.
  - None while disabled or read-only, or when a disabled group clears it.
- **Stories:** States and Themes gain a warning entry.
- **Tests:** in `lib/field-warning.test.tsx`.
- **Sign-off:** 2 tests in `RadioGroup.test.tsx` ("RadioGroup warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-11-28 — Returns to its default on form reset (GEO-979)

The same bug and fix as Checkbox. The key is on RadioGroup.Root, so the items remount with it.

- **Cause:** Base UI 1.9 keeps the value in React state behind a hidden input, and has no reset hook (no `reset` listener anywhere in its source). A form reset (`form.reset()`, `<button type="reset">`, or React 19's automatic reset after a successful `action`) reset the hidden input but not that state. Upstream: mui/base-ui#6206 and #1346, both open.
- **Fix:** the new shared `lib/use-form-reset.ts` (`useFormResetKey`; `mergeRefs` now lives in `lib/merge-refs.ts`) listens for the enclosing form's `reset` event. If the event isn't cancelled, it bumps a `key` on the Base UI root, which remounts it.
  - An uncontrolled control starts again from its default, like a native one.
  - A controlled one re-renders its hidden input from the app's value.
  - Remounting, rather than lifting the state into the wrapper, keeps Base UI in charge (for example, a Checkbox inside a CheckboxGroup gets its state from the group).
- **Tests:** uncontrolled and controlled (a change after mount). Both fail on the previous code.
- **Focus is kept** (found in coordinator review): the remount replaced the focused node, so focus fell to `<body>`. The worst case is React 19 resetting an `action` form after Enter submits it, which left keyboard and screen-reader users with no place in the page. Just before the remount, `useFormResetKey` now records where focus was inside the control, as a path of child indices from the root. After the remount it focuses the same node in the new tree with `preventScroll`. It never takes focus that was elsewhere. `:focus-visible` behaves as before: a ring after keyboard use, none after a click.
  - Focus stays on the same item, not on the one the reset checks: focus on Duo, reset to Solo, and focus is still on Duo. Test added; it fails without the fix.
- **Checked in Chromium** (Form › Reset): Duo, then Reset, gives Solo checked and `plan=solo` in FormData.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `RadioGroup.parts.tsx` (`"use client"`, one named export per part). `RadioGroup.tsx` is now a server-safe entry that rebuilds the `RadioGroup` namespace and re-exports its types and helpers, so `<RadioGroup.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-21 — ChoiceCards class strings fixed (GEO-970)

- **Bug, found in the GEO-939 research:** the ChoiceCards story joined its class strings with `+` and no spaces. Three classes ran together as `ease-[…]hover:border-fg-mutedhas-[[data-checked]]:border-accent`, so the easing, the hover border and the selected border never applied. The earlier LOG entry said this was fixed, but the code was never changed. It now passes separate strings to `cn()`.
- **Checked with Playwright.** Before the fix, the selected card kept the grey control border, and hovering didn't change any border. After the fix, the selected card has the accent border, and hovering an unselected card darkens its border.

## 2026-11-07

### Initial styling (Phase 1) — f00b5c1

Styled Radio and RadioGroup with token system as separate components.

## 2026-11-08

### Radio enhancement (GEO-902) — 49c1c73

**Valid prop (green ring only)**: Border ring turns green, but the inner dot stays accent. Why: user caught that the dot was also turning green and said "I thought we were only doing the ring." The dot is the selection indicator — it shouldn't change colour with validation state.

**Field.Item for radio options**: Each radio option wrapped in `Field.Item` instead of its own `Field.Root`. Why: `Field.Root` creates a new ID context, which blocked `data-invalid` propagation from the parent. `Field.Item` stays within the parent's Field context, so error states flow through.

**`aria-label` on every radio**: Why: when using `Field.Item` instead of `Field.Root`, the label association (`aria-labelledby`) is lost because there's no `Field.Label` generating an ID. Explicit `aria-label` ensures screen readers always have a name.

### Density-responsive gap (GEO-902) — 49c1c73

RadioGroup and CheckboxGroup both changed from hardcoded gap to `--sp-control-gap` (6px compact, 8px default, 12px comfortable). Why: the Density story showed no visible difference between densities because the gap wasn't scaling.

### Merge Radio into RadioGroup (GEO-903) — 06c84c6

**Single compound component**: `RadioGroup.Root`, `RadioGroup.Item`, `RadioGroup.Indicator`. Deleted standalone Radio. Why: shadcn/Radix have no standalone Radio — radios always exist in groups. A standalone radio makes no semantic sense (that's what Checkbox or Switch is for). Merging simplifies imports and matches user expectations.

### ChoiceCards story (GEO-903) — 06c84c6

**`Field.Item render={<label>}`**: Cards need three things: unique IDs (from Field context), label semantics (entire card clickable), and no redundant div wrapper. We tried:

1. Raw `<label>` wrapping `<span role="radio">` — axe flagged inconclusive because label text content conflicted with `aria-label`
2. `<div>` with onClick — created redundant `<div>` > `<div>` wrapper (Field.Item renders a div)
3. `Field.Item render={<label>}` — Base UI's render prop lets Field.Item render as a `<label>` instead of `<div>`. Solved all three requirements.

### Considered and rejected

**Horizontal orientation**: Built `orientation="horizontal"` prop with `flex-row flex-wrap`. User didn't like the spacing and noted only 2/8 competitors (Chakra, Carbon) offer it. Removed. Revisit if there's demand.

### Bug fixes from /improve

**ChoiceCard CSS concatenation**: Class strings concatenated with `+` but missing trailing spaces — `ease-[...)]hover:border-fg-muted` was an invalid class. Hover and selected styles weren't applying. Fixed by adding spaces.

**verify.ts 3× redundant navigation**: Each story was navigated to 3 separate times (a11y, duplicate IDs, accessible names). Consolidated into single navigation per story. ~3× faster verification.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Error message shown in stories (GEO-957, GEO-970 Part A)

- Themes story: the invalid group now shows "Select a plan". Before, it had no Field.Error.
- `pnpm verify` passes all checks.
