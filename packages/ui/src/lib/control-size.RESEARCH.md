# Control size cascade — Research (GEO-989)

Researched: 2026-11-29, from component source on GitHub main/master. Anything marked **(unverified)** I couldn't confirm. The input-size research is in `components/Input/RESEARCH.md` › "Sizes (GEO-954)".

`lib/control-size.tsx` (GEO-954) works like this:

- **Providers.** `ControlSizeProvider` is used by Form.Root, Field.Root and ButtonGroup.Root.
- **Precedence.** A control's own `size` prop wins. Otherwise the nearest container that sets a size wins (George, precedence a). A container without a size passes on what it inherited.
- **Readers.** Only Input reads it so far.

## Which controls take a container's size

| Library                | Container                                                    | Text inputs, Select, Combobox                                                             | Textarea        | OTP             | Button                                       | Choice controls, Slider                                                                    |
| ---------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | --------------- | --------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **Ant**                | ConfigProvider `componentSize`, `Form size`, `Space.Compact` | yes (Input, InputNumber, Select, TreeSelect, Cascader, DatePicker, Mentions, ColorPicker) | yes             | yes (Input.OTP) | **yes**                                      | Radio.Group, Switch, Segmented, Rate. **Not** Checkbox or Slider                           |
| **MUI**                | `FormControl size` (+ `InputBaseSizeContext`)                | yes (TextField, Select, NativeSelect, Autocomplete + its Chips)                           | yes (multiline) | n/a             | no                                           | no                                                                                         |
| **Spectrum S2**        | `<Form size>`                                                | yes (TextField, NumberField, SearchField, Picker, ComboBox, Date/Time fields)             | yes             | n/a             | **yes** (Button, ActionButton, ToggleButton) | Checkbox, CheckboxGroup, RadioGroup, Switch, Slider, RangeSlider. **Not** SegmentedControl |
| **Carbon**             | `<Layout size>` (CSS class; components opt in)               | yes (text, number, search, select, list-box; clamped xs–lg)                               | no              | n/a             | **yes**                                      | ContentSwitcher only                                                                       |
| **Mantine**            | theme `Input` defaultProps (no Form size)                    | yes (TextInput, NumberInput, Select, MultiSelect, Autocomplete, NativeSelect)             | yes             | yes (PinInput)  | no                                           | no                                                                                         |
| **Chakra v3**          | per-recipe `defaultVariants`; ButtonGroup → Buttons          | per recipe                                                                                | per recipe      | per recipe      | ButtonGroup only                             | per recipe                                                                                 |
| shadcn, Primer, GOV.UK | none                                                         | —                                                                                         | —               | —               | —                                            | —                                                                                          |

**Precedence and nesting**

- **Ant.** `prop ?? compactSize ?? ctx`. For Button it's `prop ?? compactSize ?? groupSize ?? ctx`. An unsized inner provider inherits the outer one.
- **MUI.** The prop beats FormControl. Select resolves `own ?? input ?? formControl`.
- **S2.** Form fills only `undefined` props, so the prop wins. A nested Form resets to M (it doesn't read its parent).
- **Carbon.** The nearest Layout wins, by CSS inheritance.

**Beyond form controls.** Ant's ConfigProvider size also reaches Table, Tabs, Pagination, Card, Avatar, Descriptions, List and Steps.

**App-wide default.** Ant's ConfigProvider `componentSize` and Mantine's theme `defaultProps` set one size for the whole app. Our `ControlSizeProvider` isn't public; the package only exports `components/*`.

## Southpaw today (geo-954-input-sizes @ a083d54)

| Control                                     | Own `size`                                              | Reads ControlSizeContext | Reads ButtonGroup size                          |
| ------------------------------------------- | ------------------------------------------------------- | ------------------------ | ----------------------------------------------- |
| Input (+ Phone, Card, Password)             | sm/md/lg                                                | **yes**                  | via ControlSize                                 |
| NumberField                                 | sm/md/lg (`--sp-nf-height`)                             | no                       | no                                              |
| Combobox, Autocomplete                      | sm/md/lg (`--sp-cb-height`, rows via `menuItemClasses`) | no                       | no                                              |
| OTPField                                    | sm/md/lg (`--sp-otp-size`, digit text sm/lg/xl)         | no                       | no                                              |
| Select                                      | **none** (GEO-990)                                      | —                        | —                                               |
| Textarea                                    | **none** (GEO-991)                                      | —                        | —                                               |
| Button                                      | sm/md/lg/icon                                           | no                       | yes (`ButtonGroupContext`)                      |
| Toggle                                      | sm/md/lg/icon                                           | no                       | yes (ToggleGroup provides `ButtonGroupContext`) |
| Slider                                      | sm/md/lg (track and thumb)                              | no                       | no                                              |
| Checkbox, Switch, RadioGroup, CheckboxGroup | **no size**                                             | —                        | —                                               |

## Gaps

1. **NumberField, Combobox, Autocomplete and OTPField** don't read the context. This is the ticket's core.
2. **Button and Toggle** don't take a Form or Field size (Ant, S2, Carbon). In an lg Form, `Form.Submit` stays md.
3. **Slider** doesn't take a Form size (S2).
4. **Checkbox, Switch and RadioGroup have no size at all** (S2 sizes all three from Form; Ant sizes Radio.Group and Switch). Adding sizes is a feature, not an adoption.
5. **No app-wide default** (Ant ConfigProvider, Mantine theme defaults).
6. **Non-control components** (Ant's Table, Tabs, Card…). Our app-wide axis is density (`data-density`), which already reaches everything.

## Decisions (George, 2026-11-29: "sizes all a")

1. **The four controls in the ticket** (NumberField, Combobox, Autocomplete, OTPField) read the shared size. **Yes.**
2. **Button and Toggle** take a container's size. **Yes.**
3. **Slider** takes it. **Yes.**
4. **Checkbox, Switch and RadioGroup sizes** need their own ticket: **GEO-995.**
5. **A public `SizeProvider`.** **Yes.**
6. **Sizing non-control components.** **Rejected**, because density already covers it. Logged in SizeProvider/LOG.md.

As built, see each component's LOG. Combobox and Autocomplete use `useReportControlSize`, because their Field sits inside the Root.
