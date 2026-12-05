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

## Labels on group controls and comboboxes (GEO-994)

Researched 2026-12-05 from GitHub source (main/master) and official docs. Base UI was read from the local 1.9.0 copy. Anything not confirmed in source is marked (unverified).

### Southpaw today (all 544 component stories, measured in Chromium)

A probe looked for every `<label for>` whose target is missing or not labelable. 45 stories have one.

| Control in a Field             | `for` points at           | Accessible name                                         | Clicking the label          |
| ------------------------------ | ------------------------- | ------------------------------------------------------- | --------------------------- |
| RadioGroup                     | an id that no element has | right (`aria-labelledby`)                               | does nothing                |
| ToggleGroup                    | an id that no element has | right only when the story sets `aria-labelledby` itself | does nothing                |
| Combobox, Autocomplete         | an old id                 | right (`aria-labelledby`)                               | **doesn't focus the input** |
| Combobox select panel (button) | an old id                 | right                                                   | doesn't focus               |
| Toggle, Button                 | an id that no element has | **the Field label names nothing**                       | does nothing                |
| CheckboxGroup                  | no `for`                  | right                                                   | does nothing                |
| Select, NumberField, Input…    | the real control          | right                                                   | focuses it                  |

**Causes** (Base UI 1.9 `internals/labelable-provider`)

- Field.Root's `controlId` starts as a generated id. A control replaces it by calling `useLabelableId`. Registering `null` suppresses `htmlFor`.
- CheckboxGroup registers `null` on purpose: "the group is the field's control and takes its name from `aria-labelledby`".
- RadioGroup and ToggleGroup never register, so the generated id is left dangling.
- Combobox registers at its Root. Our pattern puts `Field.Root` _inside_ `Combobox.Root`, so the Field's own id is never claimed.
- Toggle and Button don't take part at all.

**Why the CLI audit missed it.** axe-core has no rule for a dangling `for`. Chrome DevTools ("Incorrect use of `<label for=FORM_ELEMENT>`") and the Nu HTML Checker do report it. The HTML spec says `for` "must be the ID of a labelable element".

### Competitors

| Library               | Group label (radio, checkbox, segmented)                                                              | How the group is named                                      | Clicking the group label                                     | Combobox label                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| shadcn/ui             | `<legend>` in `<fieldset>` (FieldLegend); its radio example uses a `<label>` with no `for`            | fieldset/legend                                             | nothing                                                      | `<label for=input>`                                                            |
| Mantine               | `<div id>` (Input.Wrapper `labelElement="div"`; InputLabel drops `htmlFor` on non-labels)             | `aria-labelledby` on the inner `role=radiogroup` or `group` | nothing                                                      | `<label for=input>`                                                            |
| Chakra v3 / Ark / Zag | Fieldset + legend recommended; Ark `RadioGroup.Label` is a `<span>`                                   | `aria-labelledby`                                           | **focuses the checked item, or the first enabled one** (Zag) | `<label for=control>`                                                          |
| MUI                   | `FormLabel component="legend"` in `FormControl component="fieldset"`                                  | fieldset/legend (+ `aria-labelledby` in the demo)           | nothing                                                      | `<label for=input>`                                                            |
| Ant Design            | `<label for>` pointing at a `<div role=radiogroup>` (the same bug as ours; `htmlFor={null}` opts out) | effectively none                                            | nothing                                                      | `<label for=input>`                                                            |
| GOV.UK                | `<legend>` in `<fieldset>`                                                                            | fieldset/legend                                             | nothing                                                      | `<label for=id>` (accessible-autocomplete)                                     |
| Carbon                | `<legend>` in `<fieldset>`                                                                            | fieldset/legend                                             | nothing                                                      | `<label for=input>`                                                            |
| React Aria / Spectrum | `<span id>` (`labelElementType: 'span'`)                                                              | `aria-labelledby`                                           | nothing                                                      | `<label for=input>`; a non-native label gets an onClick that focuses the input |
| Primer                | `<legend>` in `<fieldset>`, or a `<div role=group aria-labelledby>`                                   | fieldset/legend or `aria-labelledby`                        | nothing                                                      | `<label for=input>`; `as="span"` or `as="legend"` drops `for`                  |

**Takeaways**

- No library except Ant points a `<label for>` at a group.
- Groups are named by fieldset/legend or by `aria-labelledby` from a non-`<label>` element.
- Comboboxes always use a native `<label for=input>`.
- One library (Chakra/Zag) focuses the group's checked or first item when the group label is clicked.
- No library warns about a dangling `for`. React Aria and Primer warn when a group has no label at all.

**Guidance**

- **APG Radio Group:** the radiogroup "has a visible label referenced by aria-labelledby".
- **APG Toolbar:** the toolbar's visible label is "referenced by aria-labelledby on the toolbar element".
- **Base UI handbook ("Labeling control groups"):** put radio and checkbox groups in `Fieldset.Root` with `Fieldset.Legend`, and keep `Field.Label` for single controls.

**Sources**

- shadcn `apps/v4/registry/.../field.tsx` and `field.mdx`
- Mantine `Radio/RadioGroup`, `utils/InputsGroupFieldset`, `Input/InputLabel`
- Ark `radio-group/use-radio-group.ts`, `field/use-field.ts`; Zag `radio-group.connect.ts`; Chakra `checkbox.mdx` ("CheckboxGroup + Field vs Fieldset")
- MUI `RadioButtonsGroup` demo, `useAutocomplete.js`
- Ant `form/FormItem/index.tsx`, `radio/group.tsx`
- GOV.UK `radios/template.njk`, `fieldset/template.njk`
- Carbon `RadioButtonGroup.tsx`, `CheckboxGroup.tsx`, `ComboBox.tsx`
- React Aria `useRadioGroup.ts`, `useCheckboxGroup.ts`, `label/useLabel.ts`, `useComboBox.ts`
- Primer `CheckboxOrRadioGroup.tsx`, `FormControlLabel.tsx`
- Base UI 1.9 `checkbox-group/CheckboxGroup`, `radio-group/RadioGroup`, `labelable-provider/*`
- WHATWG label element; Nu HTML Checker; Chrome DevTools issues; APG Radio Group and Toolbar patterns

### Decisions (George, 2026-12-05: "994 a a a a a a")

1. **Groups:** they register a `null` control id. Field.Label renders a non-`<label>` (`nativeLabel={false}`) that names the group through `aria-labelledby`. ToggleGroup takes it automatically.
2. **Clicking a group label** focuses the current tab stop: the checked or pressed item, else the first enabled one (Chakra/Zag).
3. **Combobox, Autocomplete and the select panel:** the control takes the Field's control id, so `for` matches.
4. **A lone Toggle or Button:** no `for`, and `aria-labelledby="<field label> <itself>"`.
5. **`pnpm verify`** checks that every `<label for>` points at a labelable element.
6. **Field.Label stays supported for groups.** Each group component gets a "Field label or Fieldset legend" story, with a note on when to use which.

As built, see Field/LOG.md.
