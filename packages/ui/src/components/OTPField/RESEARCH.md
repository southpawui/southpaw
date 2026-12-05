# OTPField — Competitive Research

Researched: 2026-11-08, rewritten 2026-11-16 (GEO-930, all 9 libraries)

## Baseline: what Base UI 1.9 already gives us

`@base-ui/react/otp-field` (marked **preview** upstream, so its API may still change):

- `length` (required). It warns in development if the number of rendered `<OTPField.Input>`s doesn't match.
- `validationType`: `numeric` (default) | `alpha` | `alphanumeric` | `none`. Plus `normalizeValue(value)` for custom sanitising (e.g. strip dashes, uppercase), and `inputMode` override.
- `mask`: slots render as `type="password"`.
- `autoComplete="one-time-code"` by default, on the first slot only. Only slot 1 has `maxLength={length}`, so iOS/Android SMS autofill and password managers fill the whole code.
- `autoSubmit`: calls `form.requestSubmit()` when complete.
- Paste spreads across the slots, and IME composition is buffered.
- Backspace/Delete clear and move focus; arrow keys move between slots.
- **Roving tabindex:** only the active slot is tabbable, so the field is one tab stop.
- `enterKeyHint` is `next` on each slot and `done` on the last.
- `onValueChange`, `onValueComplete`, `onValueInvalid` (fires when rejected characters were typed or pasted).
- `name`/`form`, plus a hidden input for native form submit. `required`, `disabled`, `readOnly`.
- Field integration: `aria-invalid` and the `data-invalid`/`data-filled`/`data-complete` state attributes.
- `OTPField.Separator` (Base UI Separator, `role="separator"`).
- **Labelling:** slot 1 is labelled by the Field label (`aria-labelledby`). Slots 2..N inherit the same label unless given their own `aria-label`. Out of the box, a screen reader hears "Verification code" N times with no position.

## Feature comparison

| Feature                                  | shadcn¹                           | Mantine               | Chakra                 | MUI² | Ant                                   | GOV.UK³               | Carbon | Spectrum | Primer⁴          | Base UI             | Ours (current)     |
| ---------------------------------------- | --------------------------------- | --------------------- | ---------------------- | ---- | ------------------------------------- | --------------------- | ------ | -------- | ---------------- | ------------------- | ------------------ |
| Segmented slots                          | Yes                               | Yes                   | Yes                    | Demo | Yes                                   | **No — one input**    | —      | —        | No — one input   | Yes                 | Yes                |
| Single-input pattern                     | Yes (hidden input + visual slots) | No                    | No                     | No   | No                                    | **Yes (recommended)** | —      | —        | Yes              | No                  | No                 |
| Custom length                            | Yes                               | Yes                   | Yes                    | Demo | Yes (default 6)                       | Any                   | —      | —        | Any              | Yes                 | Yes                |
| Auto-render slots from length            | No                                | Yes                   | Closed component       | No   | Yes                                   | —                     | —      | —        | —                | No                  | No                 |
| Groups / separator                       | Groups + Separator                | No                    | Group + separator      | Demo | `separator` node or `fn(index)`       | —                     | —      | —        | —                | Separator           | Manual `-`         |
| Character type (numeric/alpha/alnum)     | `pattern` regex                   | `type` incl. RegExp   | `type`                 | Demo | No                                    | Numeric               | —      | —        | —                | `validationType`    | Not exposed        |
| Sanitise / format input                  | No                                | No                    | `sanitizeValue`        | No   | `formatter`                           | —                     | —      | —        | —                | `normalizeValue`    | Not exposed        |
| Mask                                     | No                                | `mask`                | `mask`                 | No   | `mask` (bool or custom char)          | —                     | —      | —        | —                | `mask` (bool)       | Not exposed        |
| Placeholder per slot                     | No                                | `placeholder` (○)     | `placeholder` (○)      | No   | No                                    | —                     | —      | —        | —                | Native attr         | No                 |
| One-time-code autocomplete               | Yes                               | `oneTimeCode`         | `otp`                  | No   | No                                    | Yes                   | —      | —        | Yes              | Default on          | Default (unstyled) |
| Auto-submit on complete                  | No                                | No                    | `autoSubmit`           | No   | No                                    | —                     | —      | —        | —                | `autoSubmit`        | Not exposed        |
| Blur on complete                         | No                                | No                    | `blurOnComplete`       | No   | No                                    | —                     | —      | —        | —                | No                  | No                 |
| Select on focus                          | No                                | No                    | `selectOnFocus`        | No   | No                                    | —                     | —      | —        | —                | No                  | No                 |
| Fake caret / active-slot highlight       | Yes                               | No                    | No                     | No   | No                                    | —                     | —      | —        | —                | `data-*` only       | No                 |
| Sizes                                    | No                                | xs–xl                 | 2xs–2xl                | No   | sm/md/lg                              | —                     | —      | —        | —                | —                   | No (fixed h-12)    |
| Visual variants                          | No                                | No                    | outline/subtle/flushed | No   | outlined/filled/borderless/underlined | —                     | —      | —        | —                | —                   | No                 |
| Attached (connected) slots               | Yes (grouped slots share borders) | No                    | `attached`             | No   | No                                    | —                     | —      | —        | —                | —                   | No                 |
| Error / invalid                          | `aria-invalid`                    | `error`               | `invalid`              | —    | `status="error"`                      | Yes                   | —      | —        | Yes              | Via Field           | No styling         |
| Valid / success                          | No                                | `success`             | No                     | No   | No                                    | No                    | —      | —        | —                | —                   | No                 |
| Warning                                  | No                                | No                    | No                     | No   | `status="warning"`                    | No                    | —      | —        | —                | No                  | No                 |
| Disabled / read-only                     | Yes                               | Yes                   | Yes                    | —    | Yes                                   | —                     | —      | —        | —                | Yes                 | Disabled only      |
| Per-slot labels / translations           | Single input                      | `aria-label` (manual) | `translations`         | —    | No                                    | Single input          | —      | —        | Single input     | Manual `aria-label` | No                 |
| Resend / "Not received a code?" guidance | No                                | No                    | No                     | No   | No                                    | **Yes** (pattern)     | —      | —        | Yes (GitHub 2FA) | —                   | No                 |
| Density modes                            | No                                | No                    | No                     | No   | No                                    | No                    | No     | No       | No               | —                   | No                 |

¹ shadcn Input OTP wraps `input-otp`: one real `<input>` behind visual slots, `InputOTPGroup`/`InputOTPSeparator`, a blinking fake caret in the active slot, and `pattern` regexes (`REGEXP_ONLY_DIGITS`).
² MUI ships no OTP component. Its docs include a copy-paste OTP demo.
³ GOV.UK "Confirm a phone number": one text input with `autocomplete="one-time-code"`, `inputmode="numeric"`, `spellcheck="false"`, a fixed narrow width and extra letter spacing. The hint says where the code was sent, and there's a "Not received a security code?" link to resend. Errors: "Enter the security code" / "Enter a correct security code".
⁴ Carbon, Spectrum and Primer have no OTP component. Primer/GitHub's own 2FA uses a single TextInput with `autocomplete="one-time-code"`.

## Gaps in the current implementation

1. Hardcoded `neutral-*` colours, a fixed `h-12 w-10`, and `focus:ring` instead of `sp-focus-ring`. No themes, no density.
2. No invalid, valid, warning or read-only styling, and no filled or active-slot styling.
3. Slots 2..N have no position in their accessible name.
4. The consumer must hand-write N `<OTPField.Input />`s plus separators. There's no auto-render from `length`.
5. The separator is a raw text `-` in `neutral-300`, which fails contrast.
6. `mask`, `validationType`, `autoSubmit` and `normalizeValue` aren't shown in stories.
7. No tests, LOG.md, or States/Density/Themes stories.
8. No guidance on the GOV.UK single-input alternative.

## Accessibility notes

- **Segmented vs single input.** GOV.UK and GitHub use one input. Segmented fields are widely used and Base UI mitigates the main risks: a single tab stop, paste, autofill on slot 1, and IME buffering. Each slot still needs its position ("character 2 of 6") in its accessible name, or screen-reader users lose their place.
- **Contrast.** The separator and placeholder glyph are informational, so they need 3:1 (non-text) or 4.5:1 if they read as text.
- **Masking hurts error recovery** (GOV.UK password guidance). Make it opt-in, never the default.
- **Auto-submit and blur-on-complete move context.** WCAG 3.2.2 (On Input) allows it when users are told beforehand; recommend pairing with a description.
- **Target size.** Each slot at default density is ≥ 40px, so WCAG 2.5.8 is fine at every density. Compact is 32px.
- **Forced colours.** The slot border and focus need system colours (GEO-950 workaround: outline on focus).

## Sources

- [Base UI OTP Field](https://base-ui.com/react/components/otp-field)
- [shadcn Input OTP](https://ui.shadcn.com/docs/components/input-otp) / [input-otp](https://npmjs.com/package/input-otp)
- [Mantine PinInput](https://mantine.dev/core/pin-input/)
- [Chakra PinInput](https://chakra-ui.com/docs/components/pin-input)
- [Ant Design Input (Input.OTP section)](https://ant.design/components/input)
- [GOV.UK — Confirm a phone number](https://design-system.service.gov.uk/patterns/confirm-a-phone-number)
- [GOV.UK — Passwords (masking guidance)](https://design-system.service.gov.uk/patterns/passwords)
- [Cloud Four — Simple one-time passcode inputs](https://cloudfour.com/thinks/simple-one-time-passcode-inputs/)

## Scope decided (2026-11-16)

George agreed with all 11 recommendations ("OTP: agree"), relayed by the coordinator:

1. **Auto-render** from `length`, with `groups` and `separator` (a node or `fn(index)`). Manual composition still works.
2. **"Character n of N"** names on slots 2..N, overridable with `getSlotLabel`.
3. **Boolean `mask` only.** A custom mask character (Ant) is an approved exception; see LOG.md "Considered and rejected".
4. **`placeholder`** glyph prop, default none.
5. **`size`** sm/md/lg.
6. **`attached`** now.
7. **Variants deferred** to GEO-956 (library-wide input variants). OTPField is added to it.
8. **`valid` + `warning`.** Warning uses `var(--sp-warning)`, pending PR #44.
9. **`blurOnComplete`** and selectOnFocus, both opt-in. _Correction during the build: Base UI already selects a filled slot on every focus path, so a `selectOnFocus` prop would do nothing and was not added. See LOG.md._
10. **CSS fake caret:** static under reduced motion and hidden in forced colours.
11. **"Single input (GOV.UK)"** story using Input, plus a docs note.

---

## Messages on the code slots (GEO-988)

Researched 2026-12-03 from component source on GitHub main, plus the docs and accessibility write-ups. **(unverified)** marks what I couldn't confirm. **No real screen reader was run.** VoiceOver and NVDA need a human pass.

| Component                           | Real inputs                                                           | aria-invalid on                                                        | aria-describedby on                                                              | Per-slot label                                                | Message repeated per slot? |
| ----------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------- |
| Base UI OTPField (ours underneath)  | one per slot, plus an aria-hidden hidden input                        | every slot                                                             | **group only** (`OTPFieldRoot` merges the Field description and error ids there) | slot 0 takes the Field label; the rest take your `aria-label` | no                         |
| Chakra v3 / Ark / Zag pin-input     | one per slot, plus a hidden input                                     | every slot                                                             | group only (`PinInputControl`)                                                   | "pin code n of m"                                             | no                         |
| Ant Input.OTP                       | one per cell                                                          | every cell (deliberately not the group: "not supported on role=group") | group (from Form.Item)                                                           | "Character n of m"                                            | no                         |
| Mantine PinInput                    | one per slot, plus a hidden input                                     | every slot (boolean `error`)                                           | none in practice (no Input.Wrapper)                                              | the same `ariaLabel` on all                                   | no                         |
| shadcn / input-otp                  | **one** real input; the slots are divs                                | the docs put it on the slot divs (no effect for assistive tech)        | none built in                                                                    | n/a                                                           | no                         |
| Telerik KendoReact OTPInput (extra) | one per cell                                                          | every cell                                                             | **every cell**                                                                   | yes                                                           | **yes**                    |
| GOV.UK                              | **one input** (`autocomplete="one-time-code"`, `inputmode="numeric"`) | the input                                                              | the input                                                                        | n/a                                                           | n/a                        |
| MUI, Carbon, Spectrum S2, Primer    | no component                                                          | —                                                                      | —                                                                                | —                                                             | —                          |

**Assistive-tech notes**

- **Group name:** announced when focus moves into the group (a11ysupport.io).
- **Group description is unreliable.** VoiceOver ignores `aria-describedby` on a group (WebKit bug 256302). JAWS and Edge read it; NVDA and Chrome are reported both ways (WebAIM thread, anecdotal).
- **Radix's docs:** "there is no singular established pattern in WCAG guidelines" for split OTP inputs.
- **GOV.UK** uses one input for codes. Its stated reason, given for sort codes, is that one input avoids users "needing to read and understand multiple input labels".

### Southpaw today (measured in Chromium, OTPField States, error state)

| Element                | Labelled by        | aria-invalid | aria-describedby |
| ---------------------- | ------------------ | ------------ | ---------------- |
| Group (`role="group"`) | the Field label    | none         | the Field error  |
| Slot 1                 | the Field label    | true         | none             |
| Slots 2–6              | "Character n of 6" | true         | none             |

- **The same applies to Field.Description and Field.Warning** (GEO-955).
- **Focus is a roving tab stop:** only one slot has `tabIndex=0`. Tab enters at slot 0 on first entry, or at the slot you were last on. Typing auto-advances focus to the next slot, so **a description on every slot would be re-read after every digit typed.**

### Decisions (George, 2026-12-03: "988 a a, I'll do VoiceOver")

1. **1a.** The slot you **enter** on gets the Field's `aria-describedby` (hint, error, warning). Entering means coming from outside the group: Tab, Shift+Tab, or a click. Slots reached by typing or arrow keys don't get it, so the messages aren't re-read after every digit. The group keeps its own description.
2. **2a.** No live announcement.
3. **Screen readers.** George tests with VoiceOver. NVDA is skipped because there's no Windows machine.

### VoiceOver script (Safari + VoiceOver)

**Setup**

- Run Storybook on :6007 from `geo-988-otp-slot-descriptions`.
- In Safari › Settings › Advanced, turn on "Press Tab to highlight each item on a webpage". Without it, Tab skips the Before and After buttons.
- In VoiceOver Utility › Verbosity › Hints, turn on "Speak hints". VoiceOver reads `aria-describedby` as a hint after a short pause, so with hints off you won't hear any messages.
- Open <http://localhost:6007/iframe.html?id=components-otpfield--messages&viewMode=story> (the story by itself, without the Storybook sidebar). Reload before you start, then turn VoiceOver on with Cmd+F5.

The phrases below are what Chromium's accessibility tree exposes. VoiceOver's exact wording and order can differ ("edit text" or "text field"; it may say "group" when you enter the slots). What matters is whether the messages are read.

| #   | Do this                                                   | You should hear                                                                                                                                                 | Messages read?             |
| --- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 1   | Click "Before", then press **Tab**                        | "Hint only, edit text", then after a pause "We sent a 6-digit code to the number ending 123."                                                                   | **Yes**                    |
| 2   | Press **Tab**                                             | "With an error, invalid data, edit text", then "We sent a 6-digit code to the number ending 123. Error: Enter the full 6-digit code."                           | **Yes**                    |
| 3   | Type **4**, then **8**                                    | "4" and "Character 2 of 6, invalid data…", then "8" and "Character 3 of 6, invalid data…"                                                                       | **No**                     |
| 4   | Press **Left Arrow**                                      | "Character 2 of 6, invalid data, edit text"                                                                                                                     | **No**                     |
| 5   | Press **Tab**                                             | "Character 4 of 6, edit text" (this field starts with 482, so you enter at the first empty slot), then "We sent… Warning: This code expires in under a minute." | **Yes**, and not "invalid" |
| 6   | Press **Tab** to reach "After", then **Shift+Tab**        | The same as step 5                                                                                                                                              | **Yes**                    |
| 7   | With the mouse, click the **4th slot of "With an error"** | Focus moves to slot 3, the first empty one: "Character 3 of 6, invalid data…", then "We sent… Error: Enter the full 6-digit code."                              | **Yes**                    |
| 8   | Type **1**                                                | "1" and "Character 4 of 6, invalid data…"                                                                                                                       | **No**                     |

**Pass:** you hear the messages on steps 1, 2, 5, 6 and 7 and nowhere else. Please note any step where they're missing, repeated, or said twice.
