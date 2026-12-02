# Select Component — Competitive Research

Researched: 2026-11-08
Linear issue: GEO-900

## Libraries surveyed

| Library        | Component             | Key strengths                                                 |
| -------------- | --------------------- | ------------------------------------------------------------- |
| shadcn/ui      | Select (Radix-based)  | Composition pattern, popup matches trigger width, animation   |
| Mantine        | Select + NativeSelect | Searchable, clearable, section props for icons                |
| Chakra UI v3   | Select (Ark-based)    | Field wrapper, compound pattern, state machines               |
| MUI            | Select                | FormControl integration, native variant, dense mode           |
| Ant Design     | Select                | Searchable, multi-select, tags mode, clear button, allowClear |
| Adobe Spectrum | Picker                | Read-only state, pending state, character count alongside     |
| Radix UI       | Select                | CSS variables for width, item-aligned positioning             |
| GOV.UK         | Select                | Guidance: prefer radios over selects when possible            |
| GitHub Primer  | ActionMenu/Select     | Single + multi select, submenus, keyboard nav                 |
| Base UI        | Select                | Headless, composable, Portal, ScrollArrows                    |

## Feature comparison

| Feature               | shadcn            | Mantine   | Chakra   | MUI          | Ant              | Spectrum | Primer   | Ours                 |
| --------------------- | ----------------- | --------- | -------- | ------------ | ---------------- | -------- | -------- | -------------------- |
| Searchable/filter     | Separate Combobox | Built-in  | Separate | Separate     | Built-in         | Separate | Built-in | Separate (Combobox)  |
| Multi-select          | No                | Yes       | Yes      | Autocomplete | Yes (mode)       | No       | Yes      | No (future)          |
| Clear button          | No                | Yes       | No       | No           | Yes (allowClear) | No       | No       | Yes                  |
| Read-only state       | No                | No        | Yes      | No           | No               | Yes      | No       | Yes                  |
| Virtual scroll        | No                | No        | No       | No           | Yes              | No       | No       | Yes (optional)       |
| Grouped items         | Yes               | Yes       | Yes      | Yes          | Yes              | Yes      | Yes      | Yes                  |
| Custom item render    | Yes               | Yes       | Yes      | Yes          | Yes              | Yes      | Yes      | Yes                  |
| Disabled items        | Yes               | Yes       | Yes      | Yes          | Yes              | Yes      | Yes      | Yes                  |
| Animation             | Yes               | Yes       | Yes      | Yes          | Yes              | Yes      | No       | Yes                  |
| Popup width match     | Yes (CSS var)     | Auto      | Auto     | Auto         | Auto             | Auto     | Auto     | Yes (--anchor-width) |
| Item-aligned position | Yes (default)     | No        | No       | No           | No               | No       | No       | Yes (opt-in)         |
| Valid state           | No                | No        | No       | No           | No               | No       | No       | Yes                  |
| Density responsive    | No                | Size prop | No       | Dense mode   | Size prop        | No       | No       | Yes (tokens)         |

## Key decisions

- **Searchable**: NOT built into Select. Use Combobox (separate component) per shadcn/Radix/MUI pattern.
- **Multi-select**: NOT built into Select. Future component or Combobox with multi mode.
- **Clear button**: Added as `clearable` prop on Trigger. Ant Design's `allowClear` is the precedent.
- **Read-only**: Added as `readOnly` prop. Spectrum's pattern — shows value but not interactive.
- **Virtual scroll**: Optional via prop for lists with 100+ items. Uses CSS `content-visibility: auto` for lightweight approach, or consumer can integrate `@tanstack/react-virtual`.
- **Item-aligned positioning**: Available via `alignItemWithTrigger` on Positioner, defaults to false (dropdown-below pattern).

## Accessibility requirements (WCAG 2.1 AA)

- `role="combobox"` on trigger (Base UI handles this)
- `aria-expanded` on trigger (Base UI handles this)
- `aria-controls` linking trigger to popup (Base UI handles this)
- `aria-invalid` for error state (via Field context)
- `aria-describedby` for hints/errors (via Field context)
- `role="listbox"` on popup, `role="option"` on items (Base UI handles this)
- `aria-selected` on selected item (Base UI handles this)
- `aria-disabled` on disabled items (Base UI handles this)
- Keyboard: Tab, Space/Enter (open), ArrowUp/Down (navigate), Home/End, Escape (close), type-ahead

## Sources

- [shadcn/ui Select](https://ui.shadcn.com/docs/components/base/select)
- [Radix UI Select](https://www.radix-ui.com/primitives/docs/components/select)
- [Base UI Select](https://base-ui.com/react/components/select)
- [Mantine NativeSelect](https://mantine.dev/core/native-select/)
- [Chakra UI v3 Select](https://chakra-ui.com/docs/components/select)
- [MUI Select API](https://mui.com/material-ui/api/select/)
- [Ant Design Select](https://ant.design/components/select/)
- [Adobe Spectrum Picker](https://opensource.adobe.com/spectrum-web-components/components/picker/)
- [GOV.UK Select](https://designsystem.gov.scot/components/select)
- [GitHub Primer ActionMenu](https://primer.style/product/components/action-menu/)

---

## Sizes (GEO-990)

Researched: 2026-11-29, from component source on GitHub main/master. Anything marked **(unverified)** I couldn't confirm. Input's size research is in `Input/RESEARCH.md` › "Sizes (GEO-954)". The cascade is covered in `lib/control-size.RESEARCH.md`.

| Library     | Sizes (heights, px)               | Default | Font scales     | Chevron scales      | Popup rows scale                                                | Chips/tags scale            | Same as its input         |
| ----------- | --------------------------------- | ------- | --------------- | ------------------- | --------------------------------------------------------------- | --------------------------- | ------------------------- |
| shadcn      | sm 32 / default 36                | default | no              | no (`size-4`)       | no (`py-1.5 text-sm`)                                           | —                           | Input has no size         |
| Mantine     | xs–xl, 30/36/42/50/60             | sm      | yes (12–20)     | yes (14→28)         | **yes**: Combobox option padding and font                       | yes (Pills 18→32)           | yes                       |
| Chakra v3   | xs–lg, 32/36/40/48                | md      | yes             | yes (14/16/16/20)   | **yes**: item padding and text                                  | (unverified)                | no (lg 48 vs Input lg 44) |
| MUI         | small ~40 / medium ~56            | medium  | no (16px)       | no                  | no (plain MenuItem)                                             | yes (Chip in Autocomplete)  | yes                       |
| Ant         | small/medium/large, 24/32/40      | medium  | large only (16) | no (`fontSizeIcon`) | no (option 32px, 14px)                                          | yes (multiple-item heights) | yes                       |
| GOV.UK      | 40 fixed                          | —       | —               | —                   | native                                                          | —                           | yes                       |
| Carbon      | xs–lg, 24/32/40/48                | md      | no (14)         | —                   | **row height yes**, font no                                     | (unverified)                | yes                       |
| Spectrum S2 | S–XL, 24/32/40/48 (× touch scale) | M       | yes             | yes                 | **yes**: items, padding, section headers, descriptions, avatars | TagGroup                    | yes                       |
| Primer      | small/medium/large, 28/32/40      | medium  | small only      | —                   | native                                                          | —                           | yes                       |

**What the libraries share**

- **Trigger.** Every library with sizes uses the same heights as its text input (except Chakra lg).
- **Popup rows.** Mantine, Chakra, Carbon and S2 scale popup rows with the trigger. MUI and Ant keep the popup fixed.
- **Small sizes and touch.** Ant small, Carbon xs and S2 S are 24px, exactly the WCAG 2.5.8 floor. MUI raises touch rows to 48px.

### Southpaw today

- **Trigger.** `h-[var(--sp-control-height)] px-3 text-sm`, fixed at md. There's no `size`. `Select.Root` is Base UI's Root as-is, so there's no context for size to travel through.
- **Value.** `text-sm`, hard-coded.
- **Chevron.** `CaretDown` at a fixed 14px.
- **Clear button (`onClear`).** A Button forced to **20×20px** (`!h-5 !w-5`), which is under the WCAG 2.5.8 minimum of 24px. The spacing exception doesn't apply, because the chevron and value sit beside it.
- **Items.** Their own classes (`px-2 py-1.5 pl-8 text-sm`), with highlight as `bg-[var(--sp-state-hover)]` only.
  - A comment in Menu.parts.tsx records that tint at **1.2–1.45:1**, under the 3:1 a focus indicator needs (WCAG 1.4.11).
  - Menu, ContextMenu, Menubar and Combobox add a 2px accent bar on the highlighted row through `menuItemClasses`, which also has sm/md/lg row sizes. **Select doesn't use it.**
- **Group label, separator, scroll arrows.** Fixed sizes.

### Gaps

1. **No `size`** on Select, while Input, NumberField and Combobox all have sm/md/lg.
2. **The size has nowhere to live.** Select is compound, so it needs a size context from Root to Trigger, Value, Icon, Popup and Item, the way Combobox does it.
3. **The value text and the chevron don't scale.** Mantine, Chakra and S2 scale both. The trigger text follows lg → `text-base` like the rest of the library.
4. **Popup rows don't scale with the trigger** (Mantine, Chakra, Carbon, S2).
5. **The clear button is 20px, under the 24px minimum.** It should follow the size, with a 24px floor like Input's inner controls.
6. **The highlighted item fails 1.4.11.** The tint alone is under 3:1, and Select's rows don't match Menu and Combobox. Moving them onto `menuItemClasses` fixes both the size and the highlight.
7. **No cascade.** It should read ControlSizeContext (GEO-989).

### Decisions (George, 2026-11-29: "sizes all a")

1. **`size` on Root** with a context to the parts, like Combobox. **Yes.**
2. **The chevron scales** with the text, in Select and Combobox. **Yes.**
3. **List rows use `menuItemClasses`**, with the accent bar for WCAG 1.4.11. **Yes.**
4. **The clear button** is never under 24px. **Yes.**

See LOG.md for how it was built.

### A preset value's label before the popup opens (GEO-990, "cherry" bug)

Researched 2026-12-02 from main/master source. **(unverified)** marks what I couldn't confirm.

| Library            | How the trigger gets the label                                                                                      | If the label is unknown      | Dev warning                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------- |
| Base UI            | `Root` `items` or `itemToStringLabel`, or the value's own `label` (`resolveValueLabel.tsx`)                         | raw value                    | no                                                  |
| Radix              | mounts the items into a detached DocumentFragment while closed; `ItemText` portals into `SelectValue` (client only) | empty                        | no                                                  |
| shadcn             | inherits from Radix, Base UI or React Aria; the Base UI docs show `items`                                           | inherits                     | no                                                  |
| Mantine            | `data` up front, plus a cache of labels it has seen                                                                 | empty                        | no                                                  |
| Chakra v3          | `collection` up front                                                                                               | placeholder                  | no                                                  |
| MUI                | walks the `MenuItem` children every render; `renderValue`                                                           | empty                        | **yes**: `console.warn` for an out-of-range value   |
| Ant Design         | `options` up front, `labelInValue`, `labelRender`                                                                   | raw value                    | only when a value's label differs from its option's |
| GOV.UK             | native `<select>`                                                                                                   | browser default (unverified) | no                                                  |
| Carbon Dropdown    | the selection _is_ the item object; `itemToString`                                                                  | `''`                         | no                                                  |
| Spectrum S2        | renders the children hidden to build the collection (works during SSR too)                                          | placeholder                  | no                                                  |
| Primer SelectPanel | the selection is the item object; `.text`                                                                           | placeholder                  | no                                                  |

**Why nobody else hits it**

- Mantine, Chakra and Ant take the data up front.
- Radix, React Aria and MUI read the labels from children even while the popup is closed.
- Carbon and Primer make the selection the item object itself.

Base UI is the only one whose children-only API shows the **raw value**, and it doesn't warn. Our Select inherits that. MUI is the precedent for a dev warning.

**Decision (George, 2026-12-02: "select warning a"):** a dev-only console warning plus a docs callout. Reading labels from hidden children (Radix, React Aria, MUI) is rejected; see LOG.md.
