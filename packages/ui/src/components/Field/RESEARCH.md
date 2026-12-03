# Field — Competitive Research

Researched: 2026-11-08 (during Phase 2 enhancement)

## Status: Enhanced ✓

Field has been through full BRIEF compliance. Research was conducted during GEO-897.

## What we implemented from research

- **CharacterCount** sub-component with aria-live + over-limit styling (Spectrum, Mantine)
- **Optional indicator** on Label — "mark the minority" pattern (GOV.UK)
- **Error icon** — Phosphor WarningCircle (Carbon, shadcn pattern)
- **Hidden "Error:" prefix** for screen readers (GOV.UK)
- **Field.Group** — tight/default/loose spacing for related fields
- **Horizontal label width** — configurable via `--sp-field-label-width` CSS var (Chakra, MUI)
- **Separator** with optional label text
- **Validity** component for form library integration

## Sources consulted

- shadcn (modern Field pattern), Mantine, Chakra, MUI, Ant Design, GOV.UK, Carbon, Spectrum, Primer

---

## Warning state (GEO-955)

Researched 2026-12-02 from component source on GitHub main, plus the docs where noted. **(unverified)** marks what I couldn't confirm.

**Only Carbon and Ant have a field-level warning.** Primer (`'error' | 'success'` only), MUI (`color="warning"` is only a focus colour), Chakra v3, Mantine, Spectrum S2 and shadcn have error/invalid only. GOV.UK's Warning text is a page-level component.

| Library                                           | API                                                                                                                                             | Controls                                                                                                                                      | Border / icon                                                                               | Message colour                                     | aria-invalid?                   | Announced?                                                  | Error and warning together                                                           | Blocks submit?     |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------ |
| Carbon                                            | per-control `warn` + `warnText`                                                                                                                 | 15: text, password, textarea, select, number, combobox, dropdown, multiselect, checkbox, checkbox group, radio group, date, time (not Toggle) | border unchanged; amber `WarningAltFilled` inside the input                                 | neutral text, amber icon only                      | no (`aria-describedby` only)    | no                                                          | one at a time, error wins; disabled and read-only clear it; replaces the helper text | no                 |
| Ant                                               | `Form.Item validateStatus="warning"` + `help`; `warningOnly` rules; control `status`; context (`FormItemInputContext`, the control's prop wins) | ~11: Input, OTP, Select, Cascader, Date/TimePicker, InputNumber, Mentions, TreeSelect, AutoComplete, Transfer (not Checkbox, Radio or Switch) | `colorWarning` border, hover and focus shadow; `ExclamationCircleFilled` with `hasFeedback` | amber text (`colorWarning`, low contrast on white) | no (only when there are errors) | no                                                          | the status shows the error; **both messages listed** (errors, then warnings)         | no (`warningOnly`) |
| GOV.UK                                            | Warning text (page-level); character count                                                                                                      | —                                                                                                                                             | "!" icon `aria-hidden` + **visually hidden "Warning" prefix**                               | black, bold                                        | —                               | the character count is announced through `aria-live` polite | n/a                                                                                  | no                 |
| Primer, MUI, Chakra, Mantine, Spectrum S2, shadcn | none                                                                                                                                            | —                                                                                                                                             | —                                                                                           | —                                                  | —                               | —                                                           | —                                                                                    | —                  |

**Southpaw today**

- **Local `warning` props** on NumberField, Combobox, Autocomplete and OTPField: an amber border and `data-warning`.
  - Warning beats valid, and Field `invalid` beats both.
  - It's visual only, with no message and nothing programmatic. NumberField's LOG deferred that to this ticket.
- **Controls without a warning state:** Input, Textarea, Select, Checkbox, CheckboxGroup, RadioGroup, Switch, Slider and Toggle.
- **No `Field.Warning`.** `Field.Error` is the pattern to follow: a WarningCircle icon, a visually hidden "Error: " prefix, Base UI's message wiring, and it shows when the Root is `invalid` (GEO-957).
- **Token `--sp-warning` contrast:** 5.0:1 on white in light (AA for text, under AAA's 7:1), 13:1 in dark, and 8.1:1 in high contrast.

### Decisions (George, 2026-12-02: "955 all a")

1. **`Field.Warning`** on Base UI's Description: it's in `aria-describedby` and never sets `aria-invalid`. Triangle icon, a visually hidden "Warning: " prefix, and it shows when Field.Root has `warning`. **Yes.**
2. **Neutral message text with an amber icon** (Carbon). **Yes.**
3. **`warning` on Field.Root** reaches the controls through context; a control's own `warning` wins (Ant). **Yes.**
4. **Controls:** Input (and its variants), Textarea, Select, NumberField, Combobox, Autocomplete, OTPField, Checkbox, CheckboxGroup and RadioGroup. Not Switch, Slider or Toggle. **Yes.**
5. **Error and warning together:** the border shows the error, and both messages render, error first (Ant). **Yes.**
6. **Disabled and read-only** suppress the warning (Carbon). **Yes.**
7. **Amber border only;** the icon is in the message. **Yes.**
8. **No live announcement:** the warning is read through `aria-describedby`. **Yes.**
9. **Validation-driven warnings** (Ant `warningOnly`): **GEO-999**, blocked by this ticket.

See LOG.md for how it was built.
