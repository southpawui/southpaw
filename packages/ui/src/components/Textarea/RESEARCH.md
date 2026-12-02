# Textarea — Competitive Research

Researched: 2026-11-08 (during Phase 2 enhancement)

## Status: Enhanced ✓

Textarea has been through full BRIEF compliance. Research was conducted during GEO-899.

## What we implemented from research

- **Autosize** via CSS `field-sizing: content` (no JS library — modern approach)
- **Resize prop** — vertical/horizontal/both/none applied to wrapper div (border resizes with content)
- **Valid state** — green border + checkmark (matches Input pattern)
- **Density-responsive** padding and min-height
- **Read-only + disabled** visual states with sunken background
- **Nested radius** support
- **Character count** — via Field.CharacterCount (composition, not duplication)

## What we deliberately skipped

- Built-in character count — use `Field.CharacterCount` instead (composition over duplication)
- Markdown support — that's an editor, not a textarea

## Sources consulted

- shadcn, Mantine, Chakra, MUI, GOV.UK, Carbon, Spectrum

---

## Sizes (GEO-991)

Researched: 2026-11-29, from component source on GitHub main/master. Ant and Primer were added this time; the 2026 research above covered 7 libraries. Anything marked **(unverified)** I couldn't confirm.

| Library     | Size prop                           | What changes                                                       | Default rows | Autosize                            | Counter                                     |
| ----------- | ----------------------------------- | ------------------------------------------------------------------ | ------------ | ----------------------------------- | ------------------------------------------- |
| shadcn      | none                                | — (`px-3 py-2`, `min-h-16`, 16px mobile / 14px desktop)            | field-sizing | CSS `field-sizing`                  | no                                          |
| Mantine     | xs–xl                               | font, vertical padding (5→13px), **min-height = the input height** | —            | `autosize` + `minRows`/`maxRows`    | no (`bottomSection` slot)                   |
| Chakra v3   | xs–xl                               | text style, padding (px 2→4.5, py 1.5→3.5)                         | —            | (unverified)                        | no                                          |
| MUI         | small/medium (multiline TextField)  | padding (8.5px vs 16.5px)                                          | `rows`       | `minRows`/`maxRows`                 | no                                          |
| Ant         | small/medium/large                  | font, padding (Input's tokens)                                     | —            | `autoSize {minRows, maxRows}`       | `showCount` / `count`                       |
| GOV.UK      | none                                | — (19px, min-height 40px, vertical resize)                         | 5            | no                                  | separate Character count component          |
| Carbon      | none (Layout size doesn't reach it) | density padding only                                               | 4            | no                                  | `enableCounter`, `maxCount`, character/word |
| Spectrum S2 | S–XL (prop or Form)                 | font, field height                                                 | —            | auto-grow                           | no                                          |
| Primer      | none                                | —                                                                  | 7            | `autoSize`, `minHeight`/`maxHeight` | `characterLimit`                            |

**What the libraries share**

- **What a size changes.** With sizes, it's font and padding. Mantine also ties min-height to the input height, so a one-row textarea lines up with an Input of the same size. Nobody sizes by height presets: height stays `rows` or autosize.
- **The cascade.** Ant, MUI, S2 and Mantine send the container's size to the textarea; Carbon doesn't.

### Southpaw today

- **Text.** `text-sm` at every density.
- **Padding.** Density-aware but **not** Input's: `px-3 py-2`, compact `px-2 py-1.5`, comfortable `px-4 py-3`, using hard-coded `[[data-density=…]_&]` selectors. Input is `px-3` at every density, and its height centres the text.
- **Min-height.** Without autosize it's density-based (`min-h-20`, or 16/24), separate from `rows`, which defaults to 3.
- **Valid check.** Fixed 16px, positioned with the same density selectors.
- **Autosize.** CSS `field-sizing: content`. There's no `minRows`/`maxRows`.
- **Counter.** Field's CharacterCount (Field story "CharacterCount") already covers the counter that Ant, Carbon and Primer build in.

### Gaps

1. **No `size`**, while Input has sm/md/lg.
2. **Text and padding don't match Input.** The ticket asks for them to match at every size.
   - The text should follow Input: sm and md `text-sm`, lg `text-base`.
   - The padding should line up with Input: `px-3`, and a top/bottom padding that puts the first line where Input's text sits, `(control height − 4px border − 1lh) / 2`. That follows size and density from the control-height tokens and replaces the three hard-coded density selectors.
3. **A one-row textarea doesn't line up with an Input** of the same size (Mantine ties min-height to the input height).
4. **The valid check doesn't follow** the padding or size.
5. **No cascade.** It should read ControlSizeContext (GEO-989).
6. **Autosize has no `minRows`/`maxRows`** (Mantine, MUI, Ant, Primer). This is outside sizes, but one library has it, so it's in scope somewhere.

### Decisions (George, 2026-11-29: "sizes all a")

1. **`size` sm/md/lg** with Input's text sizes. **Yes.**
2. **Padding matches Input,** replacing the density selectors. **Yes.**
3. **The valid check follows** the padding and size. **Yes.**
4. **Autosize `minRows`/`maxRows`** is its own ticket: **GEO-996.**

See LOG.md for how it was built.
