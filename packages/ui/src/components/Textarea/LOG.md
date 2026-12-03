# Textarea — Change Log

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **`warning`** (its own prop, else the Field.Root's) gives an amber border and sets `data-warning`.
  - It outranks `valid`: no success border or check.
  - Invalid outranks it on the border.
  - A disabled or read-only control shows none.
- The message is Field.Warning.
- **Classes:** `!border-warning`, because valid and invalid are `!important` here too. Invalid's `has-[]` variant still outranks it.
- **Stories:** States and Themes gain a warning row at every size.
- **Tests:** in `lib/field-warning.test.tsx`.
- **Sign-off:** 3 tests in `Textarea.test.tsx` ("Textarea warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-12-02 — Sign-off (GEO-991)

George signed off ("sign off 991").

**Rebase:** onto GEO-992 (04d207e). Lane 4's `pointer-coarse:text-base` moved to the group's sm/md branch; see the entry below.

**Coordinator re-measure on the rebased build:**

- **Touch, at 375×812 and 932×430:** every Textarea is 16px in Sizes, States, Density and Size cascade. Nothing is clipped, and the tick and text are clear.
- **Mouse:** 14/14/16px. A one-row Textarea matches Input at every size.
- **Stories:** all 9 are clean.

**/improve (scoped): no findings.** One case I traced: the top/bottom padding formula would come out at 0px for compact sm on touch, with 24px line height in a 28px control. It doesn't happen, because `density.css` raises compact sm and md to 44px under a coarse pointer, so the padding there is 8px.

**Checks:**

- `pnpm test`: exit 0, 1678 passed.
- typecheck and lint: exit 0.
- `pnpm verify textarea`: passes, nothing flagged.

## 2026-12-02 — Sizes sm/md/lg: text and padding match Input (GEO-991)

George approved 1a, 2a and 3a ("sizes all a"). Autosize `minRows`/`maxRows` (4a) is GEO-996, not built here. The research is in RESEARCH.md › "Sizes (GEO-991)".

1. **`size` sm/md/lg (md default)**, with `data-size` on the group.
   - **Rebased onto GEO-992** (04d207e): Lane 4's `pointer-coarse:text-base` moved with the text size to the group's sm/md branch, and the textarea inherits it. lg is already `text-base`. Lane 4's test now checks the group.
   - It defaults to the nearest sized Form, Field, ButtonGroup or SizeProvider (GEO-989), then md.
   - Text follows Input: `text-sm`, or `text-base` at lg. It's set on the group, so the textarea and the valid icon share it.
2. **Padding matches Input.**
   - **Horizontal:** `px-3` at every size and density.
   - **Vertical:** `(control height − 4px border − 1lh) / 2`, which puts the first line exactly where an Input's text sits.
   - **Replaces the density selectors.** The three hard-coded `[[data-density=…]_&]` selectors are gone, because the token already follows density. Horizontal padding changes from 8px to 12px at compact and from 16px to 12px at comfortable (approved with 2a). At default md, vertical padding stays 8px.
   - **Minimum height** is the control height − 4px, so even one row, or an empty autosize field, is as tall as an Input of the same size (Mantine does the same). It replaces `min-h-20`/`16`/`24`. A 3-row md textarea is now 80px tall (76px of content plus the border); it was 84px.
3. **The valid check follows Input's.**
   - It uses the `--sp-control-icon` size, sits at `end-2.5`, and is centred on the first line.
   - The textarea gets end padding (`icon + 1rem`) when valid, so text doesn't run under the check.

**Chromium**

- **Sizes story:** a one-row Textarea next to an Input of the same size.

  | Size | Input | 1-row Textarea | Font | Line height | First-line delta |
  | ---- | ----- | -------------- | ---- | ----------- | ---------------- |
  | sm   | 32px  | 32px           | 14px | 20px        | 0                |
  | md   | 40px  | 40px           | 14px | 20px        | 0                |
  | lg   | 48px  | 48px           | 16px | 24px        | 0                |

- **Density story:** vertical padding by density and size. Horizontal padding is 12px everywhere.

  | Density     | sm  | md   | lg   |
  | ----------- | --- | ---- | ---- |
  | compact     | 2px | 4px  | 6px  |
  | default     | 4px | 8px  | 10px |
  | comfortable | 8px | 12px | 14px |

- **Valid check:** 20px icon, centred on the first line (dy 0), 12px from the edge, 36px end padding.

**Stories**

- **States and Themes:** every state at every size: default, with value, valid, error, disabled and read-only. Each is in a Field with a label, and the error state has a Field.Error.
- **Sizes (new):** each size with an Input beside a one-row Textarea.
- **Size cascade (new).**
- **Density:** all three sizes.

**Tests:** 7 new:

- token and text per size, with the textarea inheriting the text size;
- the minimum height;
- the valid icon and its room;
- the cascade from Form, Field and the prop;
- SizeProvider.

The old density-padding test now checks the new rule.

## 2026-12-02 — 16px with a touch pointer, so iOS doesn't zoom on focus (GEO-992)

iPhone Safari zooms the page into a focused field whose text is under 16px. George chose sizing by pointer type ("ios c"): `pointer-coarse:text-base`, so 16px when the primary pointer is coarse (every iPhone, portrait and landscape), and 14px with a mouse or trackpad (desktop unchanged). Research, decision and measurements: `packages/ui/RESEARCH-ios-focus-zoom.md`.

- **Changed:** the textarea gets `pointer-coarse:text-base`.
- **Test:** the class is on the textarea. Fails without the change.

## 2026-11-07

### Initial build (Phase 1) — ff665ba

Built Textarea alongside Input styling.

## 2026-11-08

### Full enhancement (GEO-899) — 939350c

**Autosize via CSS `field-sizing: content`**: No JS library needed. Why: modern CSS feature that eliminates the need for heavy autosize libraries. Falls back gracefully — textarea just doesn't auto-grow in older browsers.

**Resize prop on wrapper div**: Resize handle controls the wrapper, not just the textarea. Why: if the textarea resizes but the border stays fixed-width, it looks broken. Moving resize to the wrapper means the entire visual control (border + content) resizes together.

**Character count removed from component**: Use `Field.CharacterCount` instead. Why: composition over duplication. Character count is a Field concern, not a Textarea concern. An Input could need it too.

### Bug fixes (GEO-899)

**`:read-only` false positive** — fc75341: The `has-[:read-only]` selector on the wrapper matched `<span>` elements (like the checkmark icon) because non-form elements match `:read-only` by default in CSS. Fixed by scoping to `has-[textarea:read-only]`. Why: same bug we had with Input's phone selector `<select>` element.

**Valid/error border cascade** — a290972: Tailwind v4's utility specificity wasn't winning over the component's base border-color. Fixed with `!important`. Why: Tailwind v4 changed how specificity works compared to v3. The `!important` is scoped to the state selectors only.

**Overflow for resize** — e5998d0: Removed `overflow-hidden` thinking it was unnecessary, but CSS `resize` only works when `overflow ≠ visible`. Used `overflow-clip` instead — clips like hidden but doesn't create a scroll container (no double scrollbar risk).

**Default autosize rows**: Changed from 1 to 3. Why: a textarea with 1 visible row looks identical to an input. 3 rows immediately communicates "this is for multi-line content."

## 2026-11-21 — Type errors found by the new packages/ui typecheck (GEO-951, GEO-970 Part A)

- `rows` now goes on the rendered `<textarea>` (`render={<textarea rows={…} />}`). Field.Control's props are typed for `<input>`, so it rejected `rows`.
- The remaining textarea props are passed through with a cast, which is correct at runtime.
- Checked in Chromium: rows stay 3 by default and 5 when set.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.
