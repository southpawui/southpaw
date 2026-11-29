# Input — Competitive Research

Researched: 2026-11-08 (during Phase 2 enhancement)

## Status: Enhanced ✓

Input has been through full BRIEF compliance. Research was conducted during GEO-897.

## What we implemented from research

- **Purpose system** — 14 semantic types auto-setting width/type/autocomplete/inputMode/placeholder (Baymard Institute field-width principle)
- **Compound sub-components** — Input.Phone, Input.Card, Input.Password (shadcn compound pattern)
- **Phone formatting** — react-phone-number-input + libphonenumber-js (battle-tested libraries)
- **Card formatting** — imask for number/expiry/CVV + brand detection (Stripe pattern)
- **Password toggle** — show/hide with Phosphor Eye/EyeSlash icons (all major libraries)
- **Prepend/append addons** — content-aware padding (3 tiers: string/icon/button) (shadcn InputGroup parity)
- **Valid state** — green border + checkmark (Ant Design, Carbon pattern)
- **Density-responsive** via `--sp-control-height` token
- **Nested radius** support

## Sources consulted

- shadcn, Mantine, Chakra, MUI, Ant Design, GOV.UK, Carbon, Spectrum, Primer, Stripe

---

## Sizes (GEO-954)

Researched: 2026-11-28. I checked each library's docs and its component source on GitHub main, and give pixel values from source. Anything marked **(unverified)** I couldn't confirm.

### Competition

| Library    | Prop                     | Values                   | Default | Heights (px)              | Text scales?                   | Cascades from                                                | Textarea / Select parity                           |
| ---------- | ------------------------ | ------------------------ | ------- | ------------------------- | ------------------------------ | ------------------------------------------------------------ | -------------------------------------------------- |
| shadcn     | none (Select has `size`) | —                        | —       | 36 fixed                  | No (16px mobile, 14px desktop) | —                                                            | Select sm/default only, no Textarea size           |
| Mantine    | `size`                   | xs–xl                    | sm      | 30/36/42/50/60            | Yes, label too                 | theme `defaultProps`                                         | Full (shared `Input`)                              |
| Chakra v3  | `size`                   | 2xs–2xl                  | md      | 28/32/36/40/44/48/64      | Yes; label no                  | recipe `defaultVariants`                                     | Partial (Textarea xs–xl, Select xs–lg)             |
| MUI        | `size`                   | small/medium (+ augment) | medium  | 40/56 (outlined)          | No (padding only)              | `FormControl size`, theme                                    | Full (shared InputBase)                            |
| Ant Design | `size`                   | small/medium/large       | medium  | 24/32/40                  | Large only (14/14/16)          | `ConfigProvider componentSize`, `Form size`, `Space.Compact` | Full                                               |
| GOV.UK     | none: width classes only | —                        | —       | 40 fixed                  | No                             | —                                                            | n/a                                                |
| Carbon     | `size`                   | xs/sm/md/lg              | md      | 24/32/40/48               | No (14px fixed)                | `<Layout size density>`                                      | TextArea none; Select/NumberInput **(unverified)** |
| Spectrum 2 | `size`                   | S/M/L/XL                 | M       | 24/32/40/48 × touch scale | Yes, label + help text too     | `<Form size>` (FormContext)                                  | Full                                               |
| Primer     | `size`                   | small/medium/large       | medium  | 28/32/40                  | Small only                     | none                                                         | Select yes, Textarea no                            |

**Notes by library**

- **Mantine.**
  - `size` drives height, horizontal padding (height/3) and font.
  - Section width is height − 2px. The clear button and the loader scale through `InputContext`.
  - `size` also reaches `Input.Wrapper`, so the label uses the size's font and description/error use that font −2px.
  - `inputSize` is the HTML `size` attribute, not a visual size.
- **Chakra.**
  - `InputAddon` reuses the input's size variants.
  - `InputGroup` offsets the element padding by `--input-height`, so adornments track the height.
  - The Field label and helper text are fixed.
- **MUI.**
  - `size="small"` changes padding only; the font stays 16px.
  - `FormControl size` cascades through `useFormControl()`.
  - An IconButton inside an adornment needs its own `size="small"`.
  - `margin="dense"` is a separate vertical-spacing axis.
- **Ant.**
  - Has the strongest cascade: the `SizeContext` chain runs ConfigProvider → Form → Space.Compact → the prop. The prop wins, and the nearest provider wins.
  - Radius scales 4/6/8.
  - Form sets the label's line height to the control height so the two align.
  - Density is separate (`compactAlgorithm`).
- **GOV.UK.**
  - A 40px fixed height, and width is the only sizing axis: character classes `--width-30…2` and fluid fractions.
  - Label size (`govuk-label--s…xl`) is independent of the input.
- **Carbon.**
  - Size changes height only. Horizontal padding comes from **density** (8px condensed, 16px normal).
  - The password-visibility button scales.
  - "When in doubt, use the medium size."
- **Spectrum 2.**
  - Font, radius, icons and prefix all scale, and the default width grows with size (192/208/224/240).
  - `<Form size>` passes size to every field. `FieldLabel` and `HelpText` scale.
  - Everything is multiplied by `--s2-scale`, which is larger on touch devices.
- **Primer.**
  - Inner actions (trailing action, clear) scale 20/24/28.
  - FormControl doesn't cascade size.
  - "Use smaller sizes in compact spaces, larger sizes in open spaces."

**Cross-cutting**

- **Smallest size.** Every library's smallest size is ≥ 24px (WCAG 2.5.8). Only Spectrum scales up automatically on touch.
- **iOS focus zoom.** shadcn and Primer use 16px text on mobile, because iOS zooms the page into any input under 16px.
- **Size cascade.** Ant, MUI, Spectrum and Carbon cascade size. Mantine and Chakra only have theme defaults. shadcn, Primer and GOV.UK have none.
- **Labels scaling with size.** Mantine and Spectrum only.

### Southpaw today (fb74c5f)

**Tokens.** `--sp-control-height-sm / (md) / -lg` are density-aware:

| Density     | sm / md / lg |
| ----------- | ------------ |
| compact     | 28/32/40     |
| default     | 32/40/48     |
| comfortable | 40/48/56     |

Under a coarse pointer, compact sm and md are raised to 44px.

| Component               | `size`        | Height                       | Text                  | Padding            | Cascade             |
| ----------------------- | ------------- | ---------------------------- | --------------------- | ------------------ | ------------------- |
| Button                  | sm/md/lg/icon | control-height tokens        | sm, sm, **base**      | px-3 / px-4 / px-6 | ButtonGroup context |
| Toggle                  | sm/md/lg/icon | control-height tokens        | sm, sm, **base**      | px-3 / px-3 / px-5 | ToggleGroup         |
| NumberField             | sm/md/lg      | `--sp-nf-height` var on Root | sm, sm, **base**      | px-3 at every size | none                |
| Combobox / Autocomplete | sm/md/lg      | `--sp-cb-height` var         | sm, sm, **base**      | —                  | none                |
| OTPField                | sm/md/lg      | `--sp-otp-size` var          | sm / lg / xl (digits) | —                  | none                |
| ButtonGroup.Text        | from group    | control-height tokens        | sm, sm, base          | px-2.5 / 3 / 4     | ButtonGroup         |
| **Input**               | **none**      | `--sp-control-height`        | sm                    | pl/pr-3            | none                |
| **Select**              | **none**      | `--sp-control-height`        | sm                    | px-3               | none                |
| **Textarea**            | **none**      | rows                         | sm                    | —                  | none                |

The md heights and the "lg bumps to text-base" rule are the same across Button, Toggle, NumberField and Combobox. Field and Form have no size context.

**Input's internals are tied to `--sp-control-height`:**

- the Password toggle (a Button `size="icon"` overridden to `h/w-[calc(var(--sp-control-height)-8px)]`);
- the Phone code select (a trigger, or a static span);
- the story button addons.

The valid checkmark is a fixed `h-4 w-4`. Addon icons already use `--sp-control-icon`, which follows density, not size.

**A mismatch today:** in `<ButtonGroup size="lg">`, Buttons are 48px but an attached Input stays 40px. Button reads the group's size; Input doesn't.

### Gaps

1. **No `size` on Input**, while NumberField, Combobox, Autocomplete, OTPField, Button and Toggle all have sm/md/lg (all 9 libraries except shadcn and GOV.UK have it).
2. **Input's inner controls don't follow its height.** They'd be wrong at sm and lg once size exists. Mantine, Primer and Carbon scale them.
3. **ButtonGroup size doesn't reach Input** (the mismatch above). Ant's `Space.Compact` and MUI's `FormControl` cascade it.
4. **There's no Field- or Form-level size default** (Ant, MUI, Spectrum, Carbon), and no shared size context across form controls.
5. **Labels and help text don't scale with size** (Mantine, Spectrum).
6. **Select and Textarea have no size.** The ticket asks for parity.
7. **iOS zooms on focus**, because inputs are `text-sm` (14px) at sm and md (shadcn and Primer go 16px on mobile). This affects every text control, not only Input.
8. **No xs/xl sizes** (Mantine, Chakra and Carbon have xs or xl). Our tokens only define sm/md/lg.

### Decisions (George, 2026-11-28: "input all a")

1a `size` sm/md/lg like NumberField · 2a inner controls follow the size · 3a ButtonGroup size reaches Input · 4a `ControlSizeContext` with `size` on Field.Root and Form.Root (at sign-off, "a": the prop, then the nearest sized Form, Field or ButtonGroup, then md); other controls adopt it in follow-ups · 5a labels don't scale · 6a Select and Textarea sizes are follow-ups · 7a the iOS zoom fix is its own ticket. As built: see LOG.md.
