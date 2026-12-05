# Toggle — Change Log

## 2026-12-05 — A lone Toggle in a Field is named by the Field label (GEO-994)

- When nothing in its Field is labelable, a Toggle takes `aria-labelledby="<field label> <itself>"`, so its name is "Text style Bold", and the label has no dangling `for`. Inside a ToggleGroup the group owns the label instead. A consumer's `aria-labelledby` wins. See Field/LOG.md (decision 4a).

## 2026-11-29 — Takes a container's size (GEO-989)

- **Change:** the size order is now the prop, then the ButtonGroup or ToggleGroup, then the nearest sized Form.Root, Field.Root or SizeProvider, then md. The icon-only square follows the same order.
- **ToggleGroup:** no change. It already passes its size to its Toggles through ButtonGroupContext.
- **Decisions:** George approved this as "sizes all a", 2a (2026-11-29).
- **Tests:** 3 cascade tests.
- **Story:** "Size cascade". The Form story name was taken, so the import is aliased `FormKit`. In Chromium, Form lg is 48px, Field sm 32px and group md 40px.

## 2026-11-28 — Returns to its default on form reset (GEO-979)

A Toggle with a `name` kept its pressed state after a form reset (`form.reset()`, `<button type="reset">`, or React 19's automatic reset after a successful `action`). Its hidden input is `type="hidden"`, which a reset doesn't change, so FormData kept the changed value too: neither went back to the default.

- **Cause:** the pressed state lives in React state, in our mirror (`uncontrolled`, which drives the hidden input) and in Base UI's Toggle. Nothing listened for the reset. Base UI 1.9 has no reset handling (mui/base-ui#6206, #1346; GEO-979).
- **Fix:** the shared `useFormResetKey` (`lib/use-form-reset`), the same as Checkbox, Switch, RadioGroup and NumberField. On an uncancelled reset, `onReset` sets our mirror back to `defaultPressed`, and the key remounts Base UI's Toggle in the same render.
- **Only with a `name`** (`enabled: Boolean(name)`). Without one, the Toggle isn't a form control (a Bold button in a toolbar inside a form, say), and a reset leaves it alone, as it does a native `<button>`.
- **Focus** stays on the Toggle if it had it (`preventScroll`).
- **Tests:** uncontrolled, `defaultPressed`, controlled, nameless (unchanged) and focus kept. The uncontrolled, `defaultPressed` and focus tests fail on the previous code. The controlled test already passed, because the hidden input follows the `pressed` prop. The nameless test fails if the hook is always on.
- **Checked in Chromium** (Form › Reset): pressed, then Reset, gives `aria-pressed="false"`, the unpressed look (transparent background, control border, no outline) and no `compact` in FormData, as at load. Focus stays on the Toggle.
- **ToggleGroup with `name`** had the same bug (left, then right, then reset still submitted `right`). It's fixed in GEO-979 too (George: "a"); see ToggleGroup/LOG.md.

## 2026-11-28 — Loading fade matches Button's 0.9 (GEO-961)

George chose (a) for GEO-961. Button's double fade was already fixed in `a2f5f84` (GEO-970 Part A), and every loading Button measures 0.9.

- **Before:** Toggle's loading fade was a single fade of 0.8, so loading looked different from Button's 0.9.
- **Now:** `disabled:opacity-90`, the same as Button. Loading is busy, not unavailable, so it keeps one light fade, and disabled keeps `--sp-state-disabled-opacity`.
- **Test:** loading has `disabled:opacity-90`, and neither 0.8 nor the disabled fade.

## 2026-11-28 — Not-allowed and progress cursors when disabled or loading (GEO-978)

The same gap as Button (George chose option (a): fix it at the source). Toggle isn't built on Button, so it's fixed here too.

- **Before:** `disabled:pointer-events-none` and the base `cursor-pointer`, so a disabled or loading Toggle never showed a not-allowed cursor.
- **Now:** it keeps pointer events. The cursor is `not-allowed` when disabled and `progress` when loading, with hover removed (`withoutHover`, as read-only and inactive already used) and no press scale. Clicks are ignored, because it's natively disabled.
- **Chromium (Toggle › Loading, read-only, inactive):** loading is `progress` and disabled is `not-allowed`, both with pe auto. The background is unchanged on hover, pressed or not, there's no scale, there are 0 click events, and `aria-pressed` doesn't change.
- **Test:** the cursor, no hover classes, no `pointer-events-none`, and a click doesn't call `onPressedChange`.

## 2026-11-23 — The loading spinner is decorative (GEO-935, WCAG 2.5.3)

The same fix as Button, found in Form review.

- **Before:** a loading Toggle rendered Spinner as is, with `role="status"` and a hidden "Loading", so the name became "Loading Pin" instead of the visible "Pin".
- **Now:** the spinner gets `aria-hidden`, and the toggle's own `aria-busy` says it's busy.
- **Test:** the name is "Pin", with no status role inside.

## 2026-11-18 — Enhancement (GEO-932)

George agreed to the scope via the coordinator; the research is in RESEARCH.md. Decisions:

1. **Button's API** (1a): `variant` solid|outline|ghost (default **outline**), `color` default|brand|danger|inverse, `size` sm|md|lg|icon, `icon`, `iconPosition`, `srOnly`, `label`, `loading`.
   - Reads `ButtonGroupContext`, so size, variant, colour and disabled come from a ButtonGroup (later ToggleGroup and Toolbar), and the Toggle's own props win. Icon-only squares follow the group's size.
   - Sets `data-variant`, so attached groups can draw their dividers.
2. **The pressed look isn't colour alone** (2b, WCAG 1.4.1). Each variant has an on/off pair (Chakra):
   - **Outline:** an accent tint and an accent border, plus a **1px outline just inside the 2px border**, so the border reads thicker.
   - **Ghost:** gains a 2px accent border (it keeps a transparent 2px border when off, so nothing shifts).
   - **Solid:** goes from a muted sunken fill to the full fill.
   - **`indicator`** adds a checkmark while pressed. Its space is reserved (opacity 0) so pressing doesn't shift the layout.
   - **Why an outline and not an inset box-shadow:** the first build used a box-shadow, and Playwright showed it **removed the focus ring** from a focused pressed toggle, because `sp-focus-ring` is a box-shadow too. With an outline, a pressed and focused toggle shows the same two-tone ring as Button.
   - **No semibold when pressed (dropped from the proposal):** a weight change resizes the text, so the toggle would change width when pressed.
3. **`pressedIcon`** (3a): swaps the icon through CSS (`group-data-[pressed]/toggle:`), so the accessible name never changes. The docs say not to swap the label (Spectrum): if the meaning changes, use a Button.
4. **Icon-only name** (4a): a dev warning when `size="icon"` has no `srOnly`, `aria-label` or `aria-labelledby`.
   - **GEO-959:** every icon-only Toggle in the stories (B/I/U, Favourite, Notifications, the sizes row) needs a Tooltip once Tooltip lands. Not cherry-picked.
5. **`loading`** (5a): the spinner replaces the icon, with `aria-busy`. It's disabled, as Button is, so toggling is blocked.
6. **`readOnly`** (6a): focusable, but the state can't change.
   - Base UI's `eventDetails.cancel()` vetoes the change; `aria-disabled="true"` is used because `aria-readonly` isn't allowed on a button.
   - It drops all hover effects. Unpressed, it goes sunken like a read-only Input; pressed, it keeps its pressed look.
7. **`inactive`** (7, Primer): looks disabled, but stays focusable and hoverable so a Tooltip can explain why.
   - `aria-disabled` plus the cancelled change; no hover and no press scale.
   - Built for Button too, in its own commit. Base UI's Toggle has no `focusableWhenDisabled`, unlike its Button, so Toggle does it by hand.
8. **`name`/`value`** (8a): a hidden input that submits `value` (default "on") only while pressed, like a checkbox, and follows controlled and uncontrolled state.
   - `lib/connected.tsx` now skips `[type=hidden]` and allows `S+hidden+S` adjacency, so a named Toggle inside an attached ButtonGroup keeps its overlapping borders and rounded ends.
9. **Invalid** (10a): a danger border from `aria-invalid` (shadcn), shown inside an invalid Field in States.

**Considered and rejected (George approved these exceptions to the "one library has it" rule):**

- **`fullWidth` prop (MUI):** toggles are inline controls. ButtonGroup `grow` and `className="w-full"` cover it, matching Button.
- **Badge/count prop (Carbon `badgeCount`):** compose a `<Badge>` as children instead (WithBadge story).
- **Keybinding hint in the tooltip (Primer):** deferred to GEO-959, Tooltip.

**Stories:** Default, Variants, Indicator, Sizes, IconOnly, LoadingReadOnlyInactive, Form (live FormData output), InButtonGroup, WithBadge, States, Density, Themes. Themes shows every variant × default/brand/danger, unpressed and pressed; indicator, read-only, inactive, invalid and disabled; and inverse on a dark surface, in light, dark and high-contrast.

States has no "valid" state: a toggle is an action, not a validated value (the same reasoning as ButtonGroup).

**Seen in review, left as is:**

- **Read-only pressed** looks like normal pressed. Only unpressed read-only toggles go sunken, and the cursor is the default arrow.
- **Unpressed solid in dark mode** is a muted fill close to the surface. The text marks the control, as with ghost.

**Verified:**

- 24 Toggle tests: aria-pressed; controlled and uncontrolled; Space and Enter; variants and colours; sizes; pressedIcon; indicator; the icon-only warning; loading; readOnly; inactive; disabled; invalid; FormData; and ButtonGroup integration.
- `pnpm test`: 417 passed.
- `STORYBOOK_PORT=6009 pnpm verify toggle`: all checks pass. The WithBadge story had a redundant wrapper div, now removed.
- Looked at all 12 screenshots.
- In Playwright, a focused pressed toggle has the two-tone focus ring, with the outline at -3px offset.

## 2026-11-18 — Fits its content by default (George, at sign-off)

- **Change:** Toggle gets `w-fit`. Before, it stretched to full width inside any column flex parent (the States story showed it full width). Toggles are inline controls, which is also why `fullWidth` was rejected. `className="w-full"` (tailwind-merge replaces `w-fit`) or ButtonGroup `grow` still makes one full width.
- **ButtonGroup:** it sets its toggles back to `w-auto` (`[&>[data-slot=toggle]:not([data-icon-only])]:w-auto`), so the group's layout decides, as for Buttons: stretch in vertical and stacked groups, grow with `grow`.
- **Measured in Playwright:**
  - States toggles are 130–209px, fitting their content.
  - A vertical attached group stretches them to an even 130px (new example in InButtonGroup).
- **Icon-only toggles keep their square.** The first version of the group override also widened the joined B/I/U icon toggles (seen in the InButtonGroup screenshot). Toggle now sets `data-icon-only`, and the override skips it.
- **Tests:** the default is `w-fit` and `w-full` overrides it; the group's override class is present; an icon-only toggle in a group keeps its square (regression).

**Signed off** by George, 2026-11-18. /improve was a quick self-review of the diff with no new findings. Before it, Playwright caught and fixed the focus-ring/box-shadow conflict.

## 2026-11-21 — ToggleGroup hooks (GEO-933)

- Reads `ToggleGroupContext` (`ToggleGroup/context.ts`): a group's `readOnly` is OR-ed with the Toggle's own, and a group's `invalid` sets `aria-invalid`.
- The visible label is wrapped in `<span data-slot="toggle-label" class="inline-flex items-center gap-2">`, so a ToggleGroup's `hideLabelsBelow` can make it screen-reader-only. The gap keeps a Badge inside the label spaced as before; the WithBadge story is unchanged.
- `pnpm verify toggle` passes all checks.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.
