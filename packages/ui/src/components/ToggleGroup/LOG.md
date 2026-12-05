# ToggleGroup — Change Log

## 2026-12-05 — Named by its Field label; registers as a group (GEO-994)

- **Change:** in a Field, ToggleGroup.Root takes `aria-labelledby` from the Field.Label itself. The stories' manual `id` / `aria-labelledby` workaround is gone (In a Field; Form › Reset). It registers a `null` control id, so the label has no dangling `for`. Clicking the label focuses the pressed toggle, else the first enabled one.
- **Dev warning:** "give the group an aria-label or aria-labelledby" now checks the rendered element after the commit, because the Field label registers its id in a layout effect. Its test waits for it.
- **Rendered as a Fieldset** (`render={<ToggleGroup.Root />}`): the legend takes its own line above the items (`flex-wrap` when it has a legend child, with an 8px gap). Without this, the legend sat inline and touched "Left".
- **Story:** "Field label or Fieldset legend".

## 2026-12-02 — The hidden required input is 16px on touch (GEO-992)

- With `required`, form validation focuses a visually hidden text input for a moment before focus moves to the group. iPhone Safari zooms the page into a focused field under 16px, so that input gets `pointer-coarse:text-base` (George: "toggle yes"). Research: `packages/ui/RESEARCH-ios-focus-zoom.md`.
- **Test:** the input carries the class. Fails without the change.

## 2026-12-02 — Toggles take a container's size (GEO-989)

- **No code change.** ToggleGroup already passes its own `size` to its Toggles through ButtonGroupContext. When the group has no size, a Toggle now falls through to the nearest sized Form.Root, Field.Root or SizeProvider (Toggle's change).
- **Test:** an unsized group in an lg Form gives lg Toggles, and a group with `size="sm"` wins over the Form.

## 2026-11-28 — Returns to its default on form reset (GEO-979)

A ToggleGroup with a `name` kept its changed selection after a form reset (`form.reset()`, `<button type="reset">`, or React 19's automatic reset after a successful `action`), on screen and in FormData: its hidden inputs are `type="hidden"`, which a reset doesn't change.

- **Cause:** the value lives in React state, in our mirror (`uncontrolled`, which renders the hidden inputs) and in Base UI's ToggleGroup. Base UI 1.9 has no reset handling (mui/base-ui#6206, #1346).
- **Fix:** the shared `useFormResetKey` (`lib/use-form-reset`), as for Toggle and CheckboxGroup. On an uncancelled reset, `onReset` sets our mirror back to `defaultValue`, and the key remounts Base UI's group in the same render. A controlled group keeps the app's value.
  - **Only with a `name`** (`enabled: Boolean(name)`). A nameless group (a toolbar's text alignment, say) isn't a form control, and a reset leaves it alone.
  - The group wraps its items in `<FormResetOwner>`, so a Toggle inside with a `name` of its own doesn't add a second listener and a second remount.
  - **Focus** stays on the item that had it, not the one the reset presses.
- **Sliding indicator (GEO-974):** its layout effect depended on `[sliding, orientation, items]`, so after the remount it kept observing the detached old root, and the new root never got an indicator. `resetKey` is now a dependency. The new root starts without `data-indicator`, so the indicator is placed on the reset item with the transition off, then turned on a frame later. It doesn't slide from where the old one was, and it stays hidden when the reset leaves nothing pressed.
- **Tests:** uncontrolled (single and `multiple`), controlled, nameless (unchanged), focus on the same item, a single listener per group, the indicator placed without sliding, and the indicator hidden when nothing is pressed. The single, `multiple`, focus, listener and indicator tests fail on the previous code. The indicator test also fails without `resetKey` in the effect's dependencies, and the listener test without `FormResetOwner`. The controlled and nameless tests already passed.
- **Checked in Chromium** (Form › Reset, Alignment): Right, then Reset. The last frame before the remount has the indicator at 119px (Right). The new root's first frame is already at 0px (Left), with `data-indicator=""` (no transition) and no in-between frames, then `ready`. `--sp-tg-x` and width match Left's offset and width (0px, 53px), and FormData is `align=left`. Focus stays on Right after a click, and on Centre, with `:focus-visible`, after Space.

## 2026-11-24 — Sliding indicator: a stale first frame brought it back (GEO-974)

The flaky "hides when nothing is pressed" test was a real bug, not only test timing.

- **Cause:** on mount, `measure()` sets `data-indicator=""` and schedules a frame that sets it to `"ready"` (which enables the transition). If the press cleared before that frame ran, `measure()` removed the indicator but left the frame pending. The frame then set `data-indicator="ready"` again with nothing pressed, so the indicator came back at its old position.
- **Why it was flaky:** run on its own, the test's click lands within the first ~16ms frame, so it failed every time (the lead from Form's sign-off). In a full run, earlier tests usually let the frame fire first, so it failed about 1 run in 3.
- **Fix:** clearing the indicator also cancels the pending frame, and the frame only marks it "ready" if it's still shown.
- **Test:** a deterministic regression test controls `requestAnimationFrame`, un-presses before the first frame, then runs the frame. It fails without the fix and passes with it. The original test now passes 5 times out of 5 run alone.
- **Verify:** passes. It reports color-contrast inconclusives on Default (3 nodes), DisallowEmpty (6) and Orientation (3): axe can't determine the labels' background because of the sliding indicator, which is the root's `::before`. They predate this fix (the indicator is unchanged) and weren't recorded before. They aren't violations.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `ToggleGroup.parts.tsx` (`"use client"`, one named export per part). `ToggleGroup.tsx` is now a server-safe entry that rebuilds the `ToggleGroup` namespace and re-exports its types and helpers, so `<ToggleGroup.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-21 — Enhancement (GEO-933)

George agreed to all 17 recommendations via the coordinator; the research is in RESEARCH.md. **API change:** `ToggleGroup` is now a compound, `ToggleGroup.Root` plus `ToggleGroup.Separator`. Nothing else in the repo imported the old single component.

1. **Root plus Toggle items.** Root is Base UI ToggleGroup, and the items are our Toggle (`value` required). Root provides ButtonGroupContext, so `size`, `variant`, `color` and `disabled` reach the items and an item's own prop wins. A new `ToggleGroup/context.ts` passes `readOnly`, `invalid`, `orientation` and `attached`.
2. **`string[]` in both modes**, as in Base UI.
3. **`disallowEmptySelection`** (Spectrum), default false. Releasing the last pressed item is cancelled through `eventDetails.cancel()`.
4. **Roles:** Base UI's `role="group"` with `aria-pressed` items. A single tab stop, arrows follow the orientation, Home/End and looping work, arrows move focus without changing the selection (MUI), and disabled items are skipped. A dev warning fires when the group has no `aria-label` or `aria-labelledby`.
5. **`attached` default true** reuses `lib/connected.tsx` and adds solid dividers like ButtonGroup. `attached={false}` spaces the items with the control gap.
6. **`orientation`** and `loopFocus` come from Base UI.
7. **`grow`:** items share the full width equally.
8. **Form `name`:** one hidden input per selected value. None are rendered when the group is disabled.
9. **`required` + `invalid`:**
   - **Invalid:** sets `data-invalid`, and every item gets `aria-invalid` (danger border).
   - **Required:** a hidden input can't be constraint-validated, so a visually hidden `required` text input (`aria-hidden`, `tabIndex=-1`) blocks submission while nothing is selected. Focusing it moves focus to the first item.
   - **Connected styling:** `lib/connected.tsx` gained a generic `[data-connected-ignore]` exclusion so this input doesn't count as a segment.
   - **Story:** InField with `Field.Error match` (GEO-957).
10. **`readOnly`:** every item is focusable but nothing changes. It reaches the Toggles through context, and the root cancels changes too.
11. **Sliding indicator** (Mantine, Chakra, Ant). It's on by default for single-select attached groups; `slidingIndicator={false}` turns it off.
    - **How:** it's the root's `::before`. A pseudo-element isn't a child, so it can't disturb the connected first/last/adjacency selectors. Its position and size come from CSS variables measured from the pressed item (`offsetLeft`/`Top`/`Width`/`Height` and its border radius).
    - **Re-measured** by a MutationObserver (`data-pressed`, controlled or not) and a ResizeObserver (density, resize, font load).
    - **First placement** doesn't animate. The transition only starts once `data-indicator="ready"` is set.
    - **Pressed item:** it goes transparent, so the indicator is the fill.
    - **Reduced motion:** the transition is off.
    - **Forced colours:** the indicator is hidden and the pressed item uses `Highlight`.
    - **Checked in Playwright:**
      - it sits under the pressed item and slides when another is pressed (caught mid-slide at 169 → 175px);
      - it follows a density change (40 → 48px tall);
      - in RTL it lines up with the pressed item (physical offsets with physical left and translate);
      - the transition is 0.2s, or 0s with reduced motion.
12. **Tooltips:** deferred to GEO-959. The icon-only items in the stories (Multiple, IconOnly, HideLabels at small widths) need them.
13. **`hideLabelsBelow`** "sm" | "md": below the breakpoint, each Toggle's `[data-slot=toggle-label]` becomes `sr-only`, so the icons stay and the names are kept. At 375px the label is 1px and absolutely positioned, and "Grid" is still found by name. The overflow and dropdown mode is deferred to Toolbar (GEO-928); a note was added there.
14. **Counts:** compose a `<Badge>` (WithBadgeAndAction story).
15. **`ToggleGroup.Separator`:** runs across the group, inset only in spaced groups. The story pairs it with a plain Button action.
16. **`items` prop:** `{ value, label, icon, pressedIcon, srOnly, disabled }`, rendered as Toggles before any children. An item with an icon and no label is icon-only.
17. **Activation:** Space or Enter only, never on arrow focus (see Considered and rejected).

**Toggle changes, made here because ToggleGroup needs them:**

- Toggle reads `ToggleGroupContext`: `readOnly` is OR-ed and `invalid` becomes `aria-invalid`.
- Its visible label is wrapped in `<span data-slot="toggle-label">` (inline-flex, gap-2, so a Badge inside keeps its spacing). That's what `hideLabelsBelow` targets.

**Considered and rejected (George approved these exceptions):**

- **A count prop (Primer `count`):** compose a `<Badge>` instead, as decided for Toggle.
- **Automatic activation on arrow focus (Carbon ContentSwitcher):** that's tab semantics. Toggles act on Space and Enter, and arrows only move focus (MUI).

**Stories:** Default, Multiple, DisallowEmpty, Orientation, AttachedVsSpaced, Grow, IconOnly, HideLabels, Items, Form (live FormData), InField, ReadOnly, WithBadgeAndAction, States, Density, RTL, Themes. Themes shows every variant × default/brand/danger with the indicator; invalid, read-only and disabled; and inverse on a dark surface, in light, dark and high-contrast.

States has no "valid": selecting an option isn't validated as correct.

**Verified:**

- 24 ToggleGroup tests.
- `pnpm test`: 444 passed (29 files).
- `STORYBOOK_PORT=6009 pnpm verify togglegroup`, `toggle` and `buttongroup`: all checks pass.
- Lint is clean.
- Looked at all 17 screenshots, plus the 375px HideLabels view.

## 2026-11-21 — Separator splits an attached group (George picked B, "last of type")

- **Problem (George's review):** in an attached group, a separator read as a heavy seam, a 1px line between two full 2px item borders.
- **Options:**
  - **A:** a lighter line. Prototyped, not chosen.
  - **B:** a split, chosen by George.
- **What B does:** `lib/connected.tsx` treats a separator as a break between runs.
  - The item before it gets the run's end rounding (`:has(+[role=separator])`, or with a hidden form input in between).
  - The item after it gets the start rounding.
  - The separator becomes a `--sp-control-gap` space with no line (`!bg-transparent`, `!m-0`).
  - The result is `[Open | Closed]  [Mine]`. It works in both orientations, and ButtonGroup.Separator gets it too.
- **Checked in Playwright**, light, dark and high contrast (SeparatorSplit story, WithBadgeAndAction, ButtonGroup SeparatorAndText):
  - ArrowRight crosses the split, from Two to Three, and the separator isn't focusable;
  - the sliding indicator follows a press to the far side;
  - the separator measures 8px and transparent;
  - the radii come out as two runs.
- **Story:** SeparatorSplit (outline, solid, vertical, and the badge row, in three themes). Tests cover the connected classes (both orientations) and keyboard focus across the split.

## 2026-11-21 — Sign-off (George: ToggleGroup signed off; separator B)

/improve (a quick review of this diff) found two problems, both fixed:

1. **A Toggle with `name` right before a separator didn't get its end rounding:** its hidden input sat between it and the separator. The split selector now also matches `:has(+[type=hidden]+[role=separator])`.
2. **The sliding indicator missed items added after mount:** the MutationObserver only watched `data-pressed` attributes, and a newly inserted item already has the attribute. It now watches `childList` too and re-observes new children for resize. There's a regression test (controlled value whose item arrives in a later render).

Rejected: none.

Also: "hides when nothing is pressed" asserted synchronously, but MutationObserver callbacks run asynchronously, so it was flaky under full-suite load. It now uses `waitFor`. `pnpm test`: 447 passed twice in a row. verify togglegroup, toggle and buttongroup pass all checks.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.
