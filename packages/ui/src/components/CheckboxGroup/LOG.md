# CheckboxGroup — Change Log

## 2026-12-05 — Field label or Fieldset legend story (GEO-994)

- Base UI's CheckboxGroup already registered a `null` control id, so it had no dangling `for`. A Field.Label above it now renders a `<div>`, and clicking it focuses the first checked box, else the first enabled one. See Field/LOG.md.
- **Story:** "Field label or Fieldset legend" (`render={<CheckboxGroup.Root />}` on the Fieldset). This doesn't change the earlier "no fieldset/legend baked in" decision: it's composition, as that entry recommends.

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **No CheckboxGroup code change:** its Checkboxes take `warning` from the Field.Root, through Checkbox (see Checkbox's LOG).
- **Stories:** States and Themes gain a warning entry.
- **Tests:** in `lib/field-warning.test.tsx`.
- **Sign-off:** 1 test in `CheckboxGroup.test.tsx` ("CheckboxGroup warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-11-28 — Returns to its default on form reset (GEO-979)

After a form reset, the group kept its changed value: the boxes stayed as the user left them, and their hidden inputs went back to the states they had at mount, so the screen and FormData disagreed.

- **Cause:** the group holds its checkboxes' state in React state. Base UI 1.9 has no reset handling (mui/base-ui#6206, #1346; GEO-979).
- **Fix:** the shared `useFormResetKey` (`lib/use-form-reset`), with the key on the group root. On an uncancelled reset the group remounts, back to its `defaultValue` if uncontrolled, or re-rendered from the app's value if controlled.
- **No double remount:** the group wraps its children in `<FormResetOwner>`, which switches off each Checkbox's own reset listener. The group's remount already remounts them. A form with a group of N checkboxes now has 1 reset listener, not N + 1.
- **Focus** goes back to the checkbox that had it.
- **Tests:** uncontrolled (shown state and FormData), controlled (a change made after mount survives, and FormData matches), focus on the same checkbox, and a single listener per group. All but the controlled test fail on the previous code. The listener test fails (3 instead of 1) without `FormResetOwner`.
- **Checked in Chromium** (Form › Reset, Topics): News off and Events on, then Reset, gives News on, Events off and `topics=news` in FormData. Focus stays on Events.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `CheckboxGroup.parts.tsx` (`"use client"`, one named export per part). `CheckboxGroup.tsx` is now a server-safe entry that rebuilds the `CheckboxGroup` namespace and re-exports its types and helpers, so `<CheckboxGroup.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-09 — Full enhancement

### What changed

- Rewrote as compound export (`CheckboxGroup.Root`) wrapping Base UI's CheckboxGroup
- Removed raw HTML layout from stories — each item now uses `Field.Item` + `Field.Group direction="row"` + `Checkbox.Root`
- Group label via `Field.Label`, error via `Field.Error`, description via `Field.Description` (composition, not built-in slots)
- Density-responsive gap via `--sp-control-gap` (6/8/12px)
- 4 unit tests, 4 stories (Default, States, Density, Themes)
- All states shown in States + Themes: default, valid, error, disabled

### Why

- **Composition over slots**: Rather than building description/error slots into CheckboxGroup itself, we compose with Field sub-components. This matches how RadioGroup works and avoids duplicating Field's functionality. The consumer composes `Field.Root > Field.Label + CheckboxGroup.Root + Field.Error` — same pattern everywhere.
- **No fieldset/legend**: The RESEARCH.md flagged this as a must-add (GOV.UK pattern). However, Base UI's CheckboxGroup already renders `role="group"` and Field.Label provides `aria-labelledby`. For stronger semantics, consumers can wrap in Fieldset.Root + Fieldset.Legend. We didn't bake it in because it would force a `<fieldset>` border/padding that most consumers don't want — composition is more flexible.
- **No orientation prop**: Only Carbon (1/8) supports horizontal layout for checkbox groups. Doesn't meet the 2+ competitor threshold.

### Considered and rejected

- **Built-in Legend/Description/Error sub-components** — would duplicate what Field already provides. shadcn doesn't have a CheckboxGroup component at all — they compose with Field. We follow the same principle.
- **Horizontal orientation** — only 1/8 competitors offer it. If needed, consumer can override with `className="flex-row"` on Root.

## 2026-11-18 — Expose aria-disabled (approved shared change, GEO-896 follow-up)

- **Bug:** Base UI's CheckboxGroup, unlike its RadioGroup, doesn't set `aria-disabled` on its `role="group"`, so screen readers weren't told a disabled group is disabled. That applies whether it's disabled directly, through `Field.Root`, or through an ancestor Fieldset or ButtonGroup.
- **Found by:** dimming `Field.Label` when disabled (Field change, same day). axe then flagged the disabled group's label ("Preferences") for colour contrast, because nothing marked the labelled group as inactive. WCAG 1.4.3 exempts inactive components, but only if they're exposed as inactive.
- **Fix:** a default `render` adds `aria-disabled={state.disabled || undefined}` from Base UI's state. A consumer's own `render` still wins.
- **Tests:** `aria-disabled` is set when the group is disabled directly and when it's disabled through Field. There's none when enabled, and a consumer's `render` is respected.
- **Checks:** `pnpm verify checkboxgroup` passes all checks, including the States and Themes stories that failed before.
- **Approved** by George (2026-11-18).

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.
