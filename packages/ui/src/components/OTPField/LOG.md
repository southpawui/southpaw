# OTPField — Change Log

## 2026-12-03 — Messages on the slot you enter on (GEO-988)

Before, the Field's `aria-describedby` (hint, error, warning) sat only on the group and the hidden input. VoiceOver ignores descriptions on a group (WebKit bug 256302), so the messages were never read. Research is in RESEARCH.md › "Messages on the code slots (GEO-988)".

George chose 1a and 2a ("988 a a, I'll do VoiceOver"):

- **The slot you enter on is described.** Entering means coming from outside the group: Tab, Shift+Tab, or a click. Slots reached by typing or arrow keys aren't described, because typing moves focus, and a description on every slot would be re-read after each digit. The group keeps its own description.
- **No live announcement (2a).**
- **How it works.** The Root copies the group's `aria-describedby` onto the focused slot until a key is pressed inside the group. The keydown is caught in the capture phase, before the slot's own handler moves focus. Entering from outside resets this. The copy is re-synced after the task, because Base UI moves a click past the first empty slot back to that slot, and the slot it lands on is the one read. Leaving the group clears it, so only the focused slot is ever described. The consumer's `onFocus`, `onBlur` and `onKeyDownCapture` still run.
- **Measured in Chromium** (Messages story, via `Accessibility.getPartialAXTree`):
  - Tab in, Shift+Tab in, and a click on slot 4 (redirected to slot 3) each carry the messages.
  - Typing and ArrowLeft carry none.
  - Error slots have `aria-invalid`; warning slots don't.
- **Screen readers.** George is testing with VoiceOver using the script in RESEARCH.md. NVDA is skipped because there's no Windows machine.
- **Story:** "Messages" covers hint only, error and warning, with Before and After buttons for Tab and Shift+Tab.
- **Tests:** 8 in "OTPField slot messages (GEO-988)". Without the change, 6 fail.
- **VoiceOver:** George ran the script in RESEARCH.md in Safari and signed off ("sign off 988", 2026-12-05).

### Sign-off /improve (2026-12-05)

Findings fixed:

1. **A message that appears while you're on the entry slot wasn't added to it.** The slot kept a copy of the ids from the moment you entered. For example, an error from async validation, or a "code expired" warning on a timer, was missing. Now a MutationObserver watches the group's `aria-describedby` while focus is inside and re-syncs. Once you've pressed a key in the group, the slot stays undescribed (2a: no live announcement). Regression test added.
2. **Rendering into another window (an iframe or a pop-out) broke the typing rule.** `relatedTarget instanceof Node` is false for nodes from another window, so every move between slots counted as entering, and the messages were re-read after each digit. Now it uses `contains()` with a null check. `blurOnComplete` had the same `instanceof HTMLElement` check (it was there before GEO-988) and is fixed the same way. Regression test renders into a jsdom iframe.
3. **Test gaps:**
   - Coming back after typing (Tab out, Shift+Tab in) reads the messages again.
   - The consumer's `onBlur` and `onKeyDownCapture` still run.

Considered, not changed:

- **Paste from the context menu** moves focus inside the group with no keydown, so the slot focus lands on is described and the messages are read once. That's an entry-like move and isn't repeated, so it's left as is.
- **The last slot keeps its description while you type there**, because focus doesn't move. Typing into the entry slot doesn't change what's announced, so it's harmless.

Checks: OTPField 50 tests, full suite 1745 passing, typecheck and ESLint clean.

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **`warning` now defaults to the Field.Root's** (`useFieldWarning`); its own prop still wins.
- **None while disabled or read-only.** Before, a read-only or disabled control kept the amber.
- **Stories:** the warning state uses `Field.Root warning` and Field.Warning, so the message is announced with the control. It used to be a plain description.
- **Known, not changed here:** OTPField puts the Field's `aria-describedby` on its group and hidden input, not on each slot. That's the same for errors and descriptions, and was raised during GEO-957. The slots do get the amber border.
- **Tests:** in `lib/field-warning.test.tsx`.
- **Sign-off:** 2 tests in `OTPField.test.tsx` ("OTPField warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-12-02 — 16px with a touch pointer, so iOS doesn't zoom on focus (GEO-992)

iPhone Safari zooms the page into a focused field whose text is under 16px. George chose sizing by pointer type ("ios c"): `pointer-coarse:text-base`, so 16px when the primary pointer is coarse (every iPhone, portrait and landscape), and 14px with a mouse or trackpad (desktop unchanged). Research, decision and measurements: `packages/ui/RESEARCH-ios-focus-zoom.md`.

- **Changed:** size `sm` (14px). `md` (18px) and `lg` were already over 16px.
- **Test:** sm slots carry the class, and md doesn't need it. Fails without the change.

## 2026-11-29 — Takes a container's size (GEO-989)

- **Change:** the Root resolves `size` with `useControlSize(prop)`.
- **Precedence.** Its own `size` wins. Otherwise the **nearest** Form.Root, Field.Root, ButtonGroup or SizeProvider that sets one decides, then md (George, GEO-954 precedence a). `lib/control-size.tsx` and its RESEARCH explain the shared approach.
- **Decisions:** George approved scope as "sizes all a" (2026-11-29).
- **Tests:** 2 cascade tests.
- **Story:** "Size cascade". In Chromium the slot heights are lg 48, sm 32 and md 40px.

## 2026-11-23 — `<Form.Root>` in tests and stories (GEO-935)

Form became a namespace (`Form.Root`), so OTPField's test and story use `<Form.Root>`. No behaviour change.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `OTPField.parts.tsx` (`"use client"`, one named export per part). `OTPField.tsx` is now a server-safe entry that rebuilds the `OTPField` namespace and re-exports its types and helpers, so `<OTPField.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-21 — Slots get `aria-invalid` when the field fails validation (GEO-970)

- **Bug:** Base UI 1.9 sets each slot's `aria-invalid` only from Field.Root's `invalid` prop (`OTPFieldInput`: `'aria-invalid': !disabled && invalid`). `data-invalid`, though, comes from the field's validity state. So when a field failed validation, for example on a Base UI Form submit, the slots got `data-invalid` but no `aria-invalid`. As a result:
  - screen readers weren't told the slots were invalid;
  - the `aria-invalid:!border-danger` border never applied, so the slots stayed grey while every other control turned red.

  The ErrorSummary demo showed this.

- **Fix:** `OTPField.Input` renders through Base UI's `render` prop and sets `aria-invalid` from the field's state (`valid === false`, not disabled). It still uses Base UI's own value when that one is set. A consumer's `render` still takes over.
- **Tests:** a new test submits an empty required field inside a Form and expects `data-invalid` plus `aria-invalid="true"` on every slot. It fails without the fix.
- **Checked with Playwright on the ErrorSummary demo:** after a failed submit, every slot has `aria-invalid="true"` and the danger border (`rgb(179, 38, 30)`). Filling the code clears it.

## 2026-11-21 — Warning state now uses the `--sp-warning` token (GEO-970)

The warning border was written as `border-[var(--sp-warning,var(--sp-fg-default))]`, which fell back to a dark border while the token was still on another branch (PR #44). The token is on the base now, so the state uses the `border-warning` utility and the fallback is gone. The test now checks for `border-warning`, and the warning story's "pending the token" note is replaced with real hint text. Checked with Playwright: the border is `#b45309` in light, `#fcd34d` in dark and `#7a4100` in high contrast, the same as the token.

## 2026-11-21 — Forced-colours focus workaround removed (GEO-950, GEO-970)

`sp-focus-ring` now covers forced colours itself. Windows High Contrast strips the box-shadow ring, so the utility now adds a transparent 2px outline there, which the system paints in its own colour. So each slot's `forced-colors:focus-visible:outline-*` fallback is gone. The outline only applies in forced colours, so normal mode is unchanged. Checked with Playwright forced-colours emulation: the outline is solid 2px at offset 2px, and normal mode matches what it was before.

## 2026-11-16 — Sign-off (GEO-930)

George signed off ("signed off"). I ran `/improve` on this folder myself, since it's a single component. It found three issues, all fixed, each with a regression test:

1. **The groups/length mismatch warning ran on every render.** `console.warn` sat in the render body, so it repeated on each re-render. Fix: moved it into an effect keyed on the mismatch, so it fires once. The test re-renders and asserts a single warning.
2. **Mismatched groups produced a broken field.** `groups={[3, 2]}` with `length={6}` rendered 5 slots against `length` 6, and Base UI needs those to match (it skips the hidden form input when they don't). Fix: `length` is authoritative. Groups that don't add up are ignored, and the field renders one run of `length` slots and says so in the warning. Tested.
3. **Fixed-size slots overflowed phones.** 6 ungrouped slots at comfortable density need 348px, more than a 375px screen has after gutters; 8 ungrouped at default need 376px. A grouped field wrapped instead, leaving a separator dangling at the end of a line. Fix:
   - Slots are `w-[--sp-otp-size]` but `shrink`, with a `min-w-6` floor (24px, WCAG 2.5.8).
   - The input is `aspect-square min-h-0 w-full`. `min-h-0` stops the input's content height from overriding the square (it rendered 29×32).
   - Groups are `min-w-0`, and the root no longer wraps, so the code stays on one row.

   Measured in Playwright:
   - Desktop slots are unchanged (40×40).
   - At 375px, 8 slots are 35.9px.
   - At 320px, 8 slots are 29×29 and 4+4 are 33px.
   - No page scroll at any width.

   Added the story "8 characters, no groups" to LengthsAndGroups. A test pins the classes.

**Checks:**

- `pnpm test`: 344 passed (26 files), 31 of them OTPField.
- `STORYBOOK_PORT=6009 pnpm verify otpfield`: ALL CHECKS PASSED. 13 stories, 0 a11y violations, 0 inconclusives.
- eslint and `pnpm lint` are clean.
- Scratch-tsconfig type-check (GEO-951) is clean for OTPField.
- I re-checked the screenshots at 1280 and 320px.

No open questions.

## 2026-11-16 — Full enhancement (GEO-930)

Scope approved by George (all 11 recommendations) on 2026-11-16, relayed by the coordinator. The research is in RESEARCH.md. Base UI's OTPField is marked **preview** upstream, so its API may still change; re-check this wrapper on Base UI upgrades.

### What changed

- **Semantic tokens + density.** Slots are square at `--sp-otp-size`, which maps to `--sp-control-height(-sm|-lg)`. The gaps use `--sp-control-gap`. Hardcoded `neutral-*` classes, `h-12 w-10` and `focus:ring` are gone.
- **Auto-render (decision 1).** `<OTPField.Root length={6} />` renders the slots. `groups={[3, 3]}` derives the length and puts an `OTPField.Separator` between groups. `separator` takes a node (wrapped in a separator so `role="separator"` stays) or `fn(index)`; `null` leaves a gap only. Children switch to manual composition. A dev warning fires if `groups` don't add up to `length`.
- **Slot names (decision 2).** Slots 2..N get `aria-label="Character n of N"`, which `getSlotLabel(index, length)` can override (e.g. to translate). Slot 1 keeps the Field label, because Base UI ignores (and warns about) `aria-label` on the first slot. The root is Base UI's `role="group"` labelled by the Field label, so screen readers hear "Verification code, group" and then "Character 2 of 6" and so on. In manual composition, consumers pass `aria-label` themselves (the Composition story shows this).
- **Mask (decision 3):** Base UI's boolean `mask` (`type="password"`), surfaced in the stories.
- **Placeholder (decision 4):** one glyph on every empty slot, `fg-muted`, hidden while the slot has focus so it doesn't clash with the caret.
- **Sizes (decision 5).** sm, md and lg map to the control-height tokens. Text is `text-sm` / `text-lg` / `text-xl`.
- **Attached (decision 6).** Slots in a group overlap their 2px borders (`-ms-0.5`). Only the group's first and last slot are rounded, and the focused slot is lifted (`focus-within:z-10`) so its focus ring and border sit on top.
- **Valid + warning (decision 8).** Valid is a green border with no icon (matching NumberField). Warning uses `border-[var(--sp-warning,var(--sp-fg-default))]` and overrides valid. Field `invalid` overrides both (`aria-invalid:!border-danger`). Hover is suppressed when valid or warning is set, so the state colour doesn't flicker.
- **blurOnComplete (decision 9).** Opt-in. It wraps `onValueComplete`: the consumer's callback runs first, then the focused slot is blurred. The story warns that this moves focus (WCAG 3.2.2).
- **Fake caret (decision 10).** Each slot is wrapped in `<span data-slot="otp-field-slot">`. Its `::after` is a 1px caret, shown only while a slot is focused, empty (`:not([data-filled])`) and not read-only. It pulses with `animate-pulse`, is static under `motion-reduce`, and is hidden in forced colours, where the native caret comes back (`forced-colors:[caret-color:auto]`). Elsewhere the native caret is `caret-transparent`, so there's only one caret.
- **Single input (GOV.UK) story (decision 11).** Our `Input` with `autoComplete="one-time-code"`, `inputMode="numeric"`, `spellCheck={false}`, `maxLength`, a narrow width and letter-spacing. The hint says where the code was sent and when it expires, followed by a "Not received a code?" + "Send a new code" Button. Use it when the code length varies, when users may type it by hand from another device, or when you want the most robust autofill (GOV.UK's choice). Use OTPField when the length is fixed and the segmented look helps.
- **Separator.** A Phosphor `Minus` icon in `fg-muted` replaces the raw `-` in `neutral-300` (which failed contrast).
- **States:** default, filled, valid, warning, error, disabled, read-only. The focus ring is `sp-focus-ring` per slot, with the GEO-950 forced-colours outline workaround.
- **Function `className`** is honoured through `mergeClassName` on Root, Input and Separator (the NumberField sign-off finding).
- `OTPField.Group` is exported for manual composition.
- **Stories:** Default, States, LengthsAndGroups, Sizes, Attached, Density, Themes, CharacterTypes, MaskAndPlaceholder, Behaviour, SlotLabels, SingleInputGovUK, Composition.
- **30 unit tests.**

### Correction to decision 9: no `selectOnFocus` prop

The plan was an opt-in `selectOnFocus` (Chakra). In the build, Playwright showed that Base UI already selects a filled slot's character on every focus path: click `[0, 1]`, Tab `[0, 1]`, arrow keys `[0, 1]`, with no prop. A prop would have done nothing, so it wasn't added. The Behaviour story shows the native behaviour instead ("Filled slots select on focus (native)"), and a test pins it. Flagged to George via the coordinator.

### Verified

- `STORYBOOK_PORT=6009 pnpm verify otpfield`: all checks pass across 13 stories, with 0 a11y violations and 0 inconclusives.
- **Playwright:**
  - A slot's border darkens on hover, and Tab gives the two-tone focus ring.
  - The fake caret is 1px × 18px and pulses in the focused empty slot. It moves to the next slot after typing, isn't drawn on filled slots, has no animation under reduced motion, and isn't drawn in forced colours (where the focus outline is solid and the native caret colour returns).
  - Pasting "123-456" into the strip-dashes story gives "123456".
  - autoSubmit submits the form with `code=123456`.
  - With `--sp-warning: #b45309` set, the warning border computes to `rgb(180, 83, 9)`.
- I screenshotted and looked at every story, plus 2× zooms of the focused slot and attached focus.

### Considered and rejected

- **Custom mask character** (Ant `mask="*"`). An approved exception (George, decision 3). Base UI masks with `type="password"`, the browser's own bullets. A custom glyph needs transparent input text with an overlay, which fights the native password-manager and SMS-autofill behaviour Base UI relies on (slot 1's `autocomplete="one-time-code"` and `maxLength`). Boolean `mask` only.
- **`layout="single"` on OTPField** (option 11b). Base UI's OTPField requires N inputs, so a single-input mode would bypass the primitive. The GOV.UK pattern is covered by a story using `Input` instead (decision 11a).

### Deferred (George's decision, not rejected)

- **Visual variants** (Chakra outline/subtle/flushed, Ant filled/borderless/underlined) go to **GEO-956**, the library-wide input variants ticket. OTPField has been added to it.

### Notes for other tickets

- **GEO-959** (Tooltip on icon-only buttons): OTPField has **no icon-only buttons**. The separator is decorative (`role="separator"`, icon `aria-hidden`), and the GOV.UK story's "Send a new code" is a text Button. Nothing to retrofit.
- **GEO-957** (Field.Error with `invalid` only): the stories use `<Field.Error match>` until the coordinator's restack fix lands.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- The local `mergeClassName` helper (added in GEO-930) moved to `lib/merge-class-name.ts`, and this file imports it.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Error message shown in stories (GEO-957, GEO-970 Part A)

- Stories: the `Demo` helper's `<Field.Error match>` workaround is removed, so the stories now rely on the GEO-957 fix. The Themes "Attached, error" demo gets a message ("Enter the 6-digit code").
- `pnpm verify` passes all checks.
