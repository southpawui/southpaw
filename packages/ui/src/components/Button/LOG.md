# Button — Change Log

## 2026-12-05 — A lone Button in a Field is named by the Field label (GEO-994)

- When nothing in its Field is labelable, a Button takes `aria-labelledby="<field label> <itself>"` ("Avatar Upload"), and the label has no dangling `for`. Buttons next to a labelable control, such as an Input's clear or show-password buttons, are unchanged. A consumer's `aria-labelledby` wins. See Field/LOG.md (decision 4a).

## 2026-11-29 — Takes a container's size (GEO-989)

- **Change:** the size order is now the prop, then the ButtonGroup, then the nearest sized Form.Root, Field.Root or SizeProvider (read from `ControlSizeContext`), then md. Ant, Spectrum S2 and Carbon size Buttons from the Form; MUI and Mantine don't.
- **Effect:** in an lg Form, `Form.Submit` is lg.
- **Icon-only buttons** are square at the same inherited height (`squareSize`). Before, only a ButtonGroup's size reached them.
- **Unaffected:** inline Button addons that set their own height in `className`, such as the Input password toggle and story addons, keep that height.
- **Decisions:** George approved this as "sizes all a", 2a (2026-11-29).
- **Tests:** 3 cascade tests (Form and Field with the prop winning; a ButtonGroup inside a Form wins; icon-only square from a SizeProvider).
- **Story:** "Size cascade". In Chromium, Form lg is 48px at 16px text, `Form.Submit` is 48px, Field sm is 32px at 14px, and the icon button is 32px. The icon button is a Phosphor `DotsThree` named by its Tooltip (`type="label"`, "More options"), following the rule that every icon-only button gets a Tooltip.
  - **Fixed after the first verify.** The first build used a "⋯" glyph with `srOnly`. That gave a label-content-name-mismatch inconclusive and a contrast one, and broke the Tooltip rule. Verify now has nothing flagged.

## 2026-11-28 — Not-allowed and progress cursors when disabled or loading (GEO-978)

George chose cursor option (a): fix it in Button.

- **Before:** disabled and loading Buttons had `pointer-events: none` and the base `cursor-pointer`. The computed cursor stayed `pointer`, and the cursor you actually saw was whatever lay underneath, never not-allowed.
- **Now:**
  - Disabled, loading and inactive Buttons keep pointer events. The cursor is `not-allowed` when disabled or inactive, and `progress` when loading.
  - Every hover effect is removed (`withoutHover` on the colour × variant classes, which inactive already used), and so is the press scale.
  - Clicks are still ignored: disabled is native, and Base UI swallows activation while loading or inactive.
  - Inactive behaves exactly as before.
- **Checked in Chromium** (cursor, pointer events, background before and after hover, press scale, click):
  - **Button › Disabled:** `not-allowed`, pe auto, the background is unchanged on hover for solid, outline, brand and danger, no press scale, and 0 click events (native disabled).
  - **Button › Loading:** `progress`, pe auto, the background is unchanged on hover, no scale. The click reaches the element, but Base UI swallows it, so `onClick` isn't called (unit test).
  - **Button › Inactive:** unchanged: `not-allowed`, pe auto, no hover change, no scale.
- **Built on Button:** Accordion, Combobox, CopyButton, DescriptionList, Form, Input, NavigationMenu, Select, Slider, Toast and Toolbar inherit this. CopyButton's own workaround is removed.
- **Toggle isn't built on Button.** It had the same gap and is fixed the same way, in its own commit (see Toggle's LOG).
- **Test:** disabled, loading and inactive have the cursor and no hover, press or `pointer-events-none` classes, and clicks don't call `onClick`. An enabled Button keeps its hover and press.

## 2026-11-28 — Centre the loading spinner (GEO-978)

George: "the spinner looks a bit off-axis".

- **Cause:** the icon slot (`data-slot="button-icon"`) was a plain inline `<span>`. A normal icon is an `<svg>` child and was sized by `[&>svg]`. The loading Spinner is an inline-flex `<span>` around its svg, so it sat on the text baseline, and the space below the baseline pushed it up: dy −2px, and −3px at lg and in the 40×40 icon-only button. `[&>svg]` didn't reach its nested svg either, so it was sized at `1em` instead.
- **Fix:** all three icon slots are now `inline-flex items-center justify-center`, and use `[&_svg]` instead of `[&>svg]`, so the Spinner's svg is `--sp-control-icon` too. The idle icon and the spinner are both 20px at default density.
- **Checked in Chromium** (centre of the icon minus centre of the button), before and after:
  - **Spinners:** Button › Loading dy −2/−3 → 0, at every size and icon-only, with dx 0 for icon-only. CopyButton loading cells −2 → 0. Toggle was already 0 and is unchanged.
  - **Normal icons:** all 102 in Button › Variants, Button › Loading, Toggle and CopyButton › States are in exactly the same place.
- **Separate gap, not fixed here:** a disabled or loading Button computes `cursor: pointer` under `pointer-events: none`, so `not-allowed` never shows. CopyButton works around it; Button itself needs a decision (coordinator).

## 2026-11-23 — The loading spinner is decorative (GEO-935, WCAG 2.5.3)

- **Before:** a loading Button rendered Spinner as is, with `role="status"` and a hidden "Loading". So the name became "Loading Saving" instead of the visible "Saving".
- **Now:** the spinner gets `aria-hidden`. The button's own `aria-busy` says it's busy, and the name is the visible label.
- **Test:** the name is "Saving", with no status role inside.
- **Not changed:** Toggle renders the same Spinner when loading, so it has the same issue. That's flagged to the coordinator, not changed here.

## 2026-11-23 — Loading keeps focus (GEO-935)

The coordinator found this in Form review. Pressing an async Form.Submit dropped focus to `<body>` while it was busy.

- **Cause:** `loading` set the native `disabled` attribute, and the browser blurs a control when it becomes disabled.
- **Fix:** a loading Button now uses Base UI's `focusableWhenDisabled`, as `inactive` does. It stays focused, is `aria-disabled` and `aria-busy`, and clicks and Enter/Space do nothing. A Button that's also explicitly `disabled` stays natively disabled.
- **Tests:** focus stays through `loading`; a busy button ignores clicks; loading plus disabled is native. The GEO-961 opacity test now checks `aria-disabled` instead of `:disabled`. ButtonGroup's loading regression test is updated the same way.

## 2026-11-07

### Initial styling (Phase 1) — f5b50d1

Styled with token system. Basic unstyled Base UI wrapper.

### Full enhancement (GEO-895) — 178c84c

**Variant × Color separation**: Split visual style into `variant` (solid/outline/ghost) and `color` (default/brand/danger/inverse). Why: shadcn and Chakra both separate these concerns — combining them into a single prop (like "destructive") limits composition. A ghost danger button needs both axes.

**`label` prop**: Shorthand for children text. Why: matches the pattern where a prop is simpler than wrapping children for the common case. Label takes precedence over children so you can't have conflicting content.

**`srOnly` prop**: Screen reader label for icon-only buttons. Why: icon-only buttons need accessible names but shouldn't show visible text. This avoids verbose `aria-label` boilerplate.

**`icon` + `iconPosition`**: Icon as a ReactNode prop, not a child. Why: lets us apply asymmetric padding (less padding on the icon side) and swap the icon for a Spinner during loading without the consumer managing the layout.

**`loading` state**: Spinner replaces icon, button gets `aria-busy`. Why: every major library has this. Without it, consumers build inconsistent loading patterns.

**Nested radius via `--sp-nested-radius`**: When a button is inside a container (card, toolbar), it reads the container's radius variable and adjusts. Why: concentric border radius is a Material Design 3 principle — inner radius = outer radius - padding.

**Brand colour reserved for CTAs**: `color="default"` uses accent (not brand). Brand is only for primary CTAs. Why: user decision — brand should be rare and intentional, accent is for everyday UI controls.

## 2026-11-18 — ButtonGroup integration (GEO-896, approved shared change)

- **Reads `ButtonGroupContext`** (`../ButtonGroup/context.ts`). The group's `size`, `variant` and `color` are defaults, and the Button's own prop wins. The group's `disabled` disables every Button, even one with `disabled={false}` (MUI, Spectrum).
- **Adds `data-variant`**, so an attached ButtonGroup can draw dividers between solid buttons.
- **Icon-only size follows the group.** `size="icon"` takes the sm, md or lg square from the group's size, so it matches its neighbours. It's unchanged outside a group (still the md square).
- **Bug fix:** `disabled` is destructured out of the rest props. Before, `{...props}` came after `disabled={loading || props.disabled}`, so an explicit `disabled={false}` re-enabled a loading Button. A regression test is in ButtonGroup.test.tsx.
- **Pre-existing, not changed:** a loading Button is also `disabled`, so the disabled opacity stacks on top of `opacity-80`, which contradicts the "Loading keeps full opacity" comment. Flagged for its own ticket.
- `pnpm verify button`: all checks pass. The existing Button tests are unchanged and pass.

## 2026-11-18 — `inactive` (GEO-932, approved shared change)

- **George's decision:** build Primer's focusable "inactive" for **both** Button and Toggle, with the Button change in its own commit.
- **What it does:** `inactive` looks disabled but **stays focusable and hoverable**, so a Tooltip can explain why it's unavailable.
- **How:** Base UI Button's `disabled` + `focusableWhenDisabled`. Base UI keeps the tab stop, sets `aria-disabled="true"` (no native `disabled`), and swallows click, Enter and Space.
- **Styling:**
  - the disabled opacity and `cursor-not-allowed`;
  - pointer events stay **on** (unlike `disabled:pointer-events-none`) so a Tooltip can open;
  - hover classes are filtered out of the colour × variant map at runtime (the literals stay in the source for Tailwind);
  - no press scale;
  - `data-inactive`.
- **Precedence:** `disabled` and `loading` win over `inactive`. A ButtonGroup's `disabled` still makes it really disabled.
- **Story:** Inactive (variants, colours, icon, icon-only, and an enabled/disabled/inactive row to Tab through).
- **Tests:**
  - it's focusable and `aria-disabled`, and a click, Enter or Space doesn't call `onClick`;
  - its classes have no hover and no scale;
  - `disabled` wins.
- **Checks:** `pnpm verify button` passes all checks.
- **GEO-959:** the icon-only inactive "Settings" button in the story needs a Tooltip once Tooltip lands.

**Signed off** by George, 2026-11-18 (with Toggle). /improve was a quick self-review with no new findings.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Loading Button no longer shows the disabled fade (GEO-961, GEO-970 Part A)

- **Bug:** a loading Button is natively `disabled`. The `disabled:opacity-[--sp-state-disabled-opacity]` rule has higher specificity than `opacity-80`, so every loading Button rendered at **0.38**, the full disabled fade. The comment said loading keeps its look.
- **Fix:** the disabled fade applies only when the Button isn't loading. Loading keeps a light **`opacity-90`** (the busy cue) along with the spinner and `aria-busy`. `pointer-events-none` stays.
- **0.9, not 0.8 (George, at sign-off):** at 0.8, brand on light measured 4.5028:1, which passes AA with no margin. 0.9 gives it room.
- **Measured in Chromium (Loading story):**
  - Opacity before: all variants 0.38. After: all variants 0.9.
  - Label contrast at 0.9, composited over the page:
    - light: solid, outline and ghost 13.10, brand **5.55**, danger 5.54;
    - dark: solid 13.93, brand 7.49, danger 6.81;
    - high-contrast: solid 17.49, brand 8.07, danger 6.86.
  - Everything is at least 5.5:1. At 0.8, light-theme brand was 4.50.
- **Tests:** loading has `opacity-90` and no disabled-fade class; plain disabled keeps the disabled fade. `pnpm verify button` passes all checks.
