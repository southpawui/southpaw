# Select — Change Log

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **`warning` on Select.Trigger** (its own, else the Field.Root's) gives an amber border and `data-warning`. It outranks `valid`, and `data-[invalid]:!border-danger` outranks it.
- **Disabled and read-only live on Root,** so the trigger's `disabled:` and `data-[readonly]:` border variants clear the amber, not JS.
- **Hover** keeps the amber.
- **Stories:** States and Themes gain a warning row (mango, at every size) with a Field.Warning.
- **Tests:** in `lib/field-warning.test.tsx`.
- **Sign-off:** 2 tests in `Select.test.tsx` ("Select warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-12-02 — 16px with a touch pointer, so iOS doesn't zoom on focus (GEO-992)

iPhone Safari zooms the page into a focused field whose text is under 16px. George chose sizing by pointer type ("ios c"): `pointer-coarse:text-base`, so 16px when the primary pointer is coarse (every iPhone, portrait and landscape), and 14px with a mouse or trackpad (desktop unchanged). Research, decision and measurements: `packages/ui/RESEARCH-ios-focus-zoom.md`.

- **Changed:** the trigger, on its sm and md text size (`text-sm pointer-coarse:text-base`). Since GEO-990 the Value has no size of its own and inherits it, and lg was already 16px. The trigger is a button, so it doesn't zoom by itself, but it's included so a Select beside an Input matches it on touch (George: "yes"). shadcn has an open PR doing the same.
- **Test:** sm and md triggers carry the class, the Value inherits it, and lg doesn't need it. Fails without the change.

## 2026-12-02 — Sign-off (GEO-990)

George signed off GEO-990 ("sign off 990"). The coordinator checked it in Chromium:

- all 10 Select stories show no errors, no duplicate ids and no raw values;
- triggers are 32/40/48px and text 14/14/16px;
- rows are 28/32/40px, with the accent bar on the highlighted row;
- the clear button matches Combobox's (24/24/32px, with a 14/14/16px X).

**/improve (scoped):** one test gap. The warning's `multiple` (array) handling had no test; it has one now (see below). Nothing else was found.

**Commits:** three.

- `fix(select)`: the "cherry" stories and the label tests.
- `feat(select)`: sizes, the chevron, rows, the clear button, the cascade, the warning and the docs.
- `feat(combobox)`: the chevron and the clear button.

## 2026-12-02 — Sizes sm/md/lg (GEO-990)

George approved all four decisions ("sizes all a"). The research is in RESEARCH.md › "Sizes (GEO-990)".

1. **`size` sm/md/lg on `Select.Root`.** Root is now a thin wrapper around Base UI's Root with a size context. Its generics and props are unchanged.
   - **Trigger:** it sets `--sp-select-height` from the control-height tokens, with `data-size`, and text is `text-base` at lg. Value no longer sets its own text size.
   - **Default:** the size of the nearest sized Form, Field, ButtonGroup or SizeProvider (GEO-989), then md.
   - **Field inside the Root.** The stories often put the Field inside the Root (`<Root><Field.Root size>`), which the Root can't see. So the Trigger reports the size it sees with `useReportControlSize`, as Combobox does, and the portalled list matches.
2. **The chevron follows the text:** 14px, and 16px at lg (Mantine, Chakra, Spectrum). Combobox and Autocomplete got the same change; see Combobox's LOG.
3. **List rows use Menu's `menuItemClasses`**, which Combobox already uses.
   - **Sizes:** rows are 28, 32 and 40px, with text at 14, 14 and 16px. `inset` leaves room for the check (ps-8, ps-8, ps-10). The indicator is 16px, or 20px at lg, centred.
   - **Highlight bar:** this adds the 2px accent bar on the highlighted row. Before, the highlight was only a tint, which a comment in Menu.parts.tsx records at 1.2–1.45:1. That's under the 3:1 a focus indicator needs (WCAG 1.4.11).
4. **The clear button is never under 24px.** It was forced to 20×20 (`!h-5 !w-5`), under WCAG 2.5.8. It's now `max(24px, trigger height − 16px)`: 24/24/32px at default density, and 40px at comfortable lg. The X is 14px, or 16px at lg.

**Chromium**

| Density     | sm  | md  | lg  |
| ----------- | --- | --- | --- |
| compact     | 28  | 32  | 40  |
| default     | 32  | 40  | 48  |
| comfortable | 40  | 48  | 56  |

- **Trigger:** heights as above. Text is 14, 14 and 16px. The chevron is 14, 14 and 16px. The clear button is at least 24px. Chevron and clear are both centred (dy 0).
- **Open list:** rows are 28, 32 and 40px. The highlighted row has the 2px accent bar.
- **"Size cascade" story:** lg 48, sm 32, md 40.

**Stories**

- **States and Themes:** every state at every size. The states are default, with value, clearable, valid, error, disabled and read-only. Every Select is in a Field with a label, and the error state has a Field.Error.
- **New stories:** Sizes, and "Size cascade".
- **Density:** shows all three sizes.

**Tests:** 13 new (plus 1 for the Combobox chevron, in its own file):

- trigger token and text per size;
- the value inheriting the text size;
- the chevron at md and lg;
- list rows and the bar;
- sm rows;
- the clear button;
- the cascade: Form, a Field inside the Root (fails without the report), a Root inside a Field with the prop winning, and ButtonGroup with SizeProvider.

I updated the old height test to the new variable.

**Coordinator review: the clear button now matches Combobox's**

- **Problem:** Select's X was 20px at every size, because Button's icon slot sizes every svg to `--sp-control-icon` and that beat the X's own class. Combobox's X was 14px at every size, in a fixed 24px button.
- **One rule for both:**
  - **The X follows the chevron:** 14px, or 16px at lg. Select overrides Button's slot with `[&_svg]:!size-3.5`, or `!size-4` at lg.
  - **The button is `max(24px, control height − 16px)`** in both. At lg and at comfortable density the control is 48–56px tall, and a fixed 24px button looks undersized there. Input's inner controls already scale the same way.
- **Chromium:** Select and Combobox match at every density and size. The clear button is 24/24/32px (default density), 24/24/24 (compact) and 24/32/40 (comfortable). The X is 14/14/16px, centred (dy 0).
- **Tests:** 3 for Select's X per size, and 2 for Combobox (see its LOG).

**The "cherry" trap: a dev warning, plus docs (George: "select warning a")**

- **Warning.** `Select.Root` warns once per mount, in development only, when its initial `value` or `defaultValue` would show raw. That's a value that isn't null, with no `items`, no `itemToStringLabel`, and not an object with a `label`. Arrays count if any entry would show raw.
  - **Message:** `[Southpaw] Select: "cherry" shows as its raw value until the list first opens. Pass items to Select.Root to show its label, e.g. items={{ "cherry": "Label" }}.`
  - **Precedent:** MUI's out-of-range `console.warn`.
  - **Mount only, by design.** A value picked later from the list already has its label, because the items have mounted by then.
  - **Development detection** reads `NODE_ENV` when called, as ButtonGroup does, so tests can stub it. The warning doesn't fire in production.
- **Docs.** The Select docs page (component description) has a callout: pass `items` when the Select starts with a value, with an example.
  - Every story with a value already passes `items`.
  - I also checked ButtonGroup and ErrorSummary: their Selects already pass it.
- **Tests:** 9. Sign-off /improve added the `multiple` case: an array with a raw entry warns once, naming the first; an empty array doesn't. Otherwise: it warns once, naming the value and the fix; it warns for a controlled value; it doesn't warn with `items`, `itemToStringLabel`, an object with a label, no value, or a null value; and it doesn't warn in production. That last test fails without the development check.

### Considered and rejected

- **Reading labels from hidden children** (Radix, React Aria and MUI do this). It would mean rendering the list, hidden, while it's closed, which works against Base UI's lazy popup and duplicates Base UI's internals. George chose the warning instead.

## 2026-12-02 — Preset values showed raw in the trigger (GEO-990, coordinator)

- **Bug:** in the Default story's "Item-aligned" Select, the trigger showed "cherry" rather than "Cherry". It was on both branches, so it was already there.
- **Cause: the stories, not the component.** Base UI's `Select.Value` can only show an item's label once it knows the items. They aren't mounted until the popup first opens, so a preset value with no `items` on `Select.Root` shows the raw value. That's Base UI's documented API: "When specified, `<Select.Value>` renders the label of the selected item instead of the raw value."
- **Other stories:** every story with a preset or controlled value had it. That's six Roots: Item-aligned (cherry), Controlled/clearable, both Read-only ones (europe), and the two valid ones in States and Themes (mango).
- **Fix:** the stories share `FRUITS` and `REGIONS` maps and pass `items` on every Root that has a value. The shared FruitSelect passes it too.
- **Chromium:** the triggers now show "Cherry", "Mango" and "Europe" in Default, Read-only, States and Themes.
- **Tests:** two.
  - With `items`, the trigger shows "Cherry".
  - Without it, Base UI shows "cherry". This documents why the stories pass it.
- **Not changed in the component.** Base UI has no way to read the items' text before they mount. Deriving labels would mean rendering the list early, which works against its lazy popup.

## 2026-12-01 — `render={<Button className={fn} />}` keeps the function (GEO-958)

- **Bug:** Select.Trigger has classes of its own, so Base UI's render merge joined a render element's function className into the class attribute as source text, and the element (a Button, say) never called it.
- **Fix:** `render={keepRenderClassName(render)}` (lib/keep-render-class-name), as for Tooltip.Trigger. The element calls its function with its own state, and the part's classes are added to the result.
- **Test:** lib/keep-render-class-name.test.tsx renders it with `render={<Button className={fn} />}` and checks that the function is called, its class is applied, and no source text appears. It fails on the previous code.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `Select.parts.tsx` (`"use client"`, one named export per part). `Select.tsx` is now a server-safe entry that rebuilds the `Select` namespace and re-exports its types and helpers, so `<Select.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-07

### Initial styling (Phase 1) — 701eb6b

Styled Select with token system.

## 2026-11-08

### Full enhancement (GEO-900) — e08b97e

**Clearable with separator**: `onClear` prop on Trigger renders X button + vertical separator + chevron. Why: React Select uses this pattern — the separator visually separates the "clear" action from the "open dropdown" affordance. Without it, the X and chevron looked like one control. User feedback confirmed the separator was needed after initially shipping without it.

**Trigger auto-renders Icon**: Consumers no longer need `<Select.Icon />` — it's built into Trigger. Why: when clearable was added, consumers had to manually position Icon alongside ClearButton. This led to layout bugs (chevron appearing in the middle). Making Trigger own the trailing icon group prevents this class of bug entirely.

**ClearButton uses Button component**: Rendered as `<span role="button">` via `render` prop with `nativeButton={false}`. Why: can't nest `<button>` inside `<button>` (Select.Trigger is a button). Using our Button component instead of raw `<span>` follows the "no raw HTML" rule while avoiding DOM nesting violation.

**Virtual scroll via CSS `content-visibility`**: Applied on List with `virtualized` prop. Why: for 100+ item lists, CSS `content-visibility: auto` lets the browser skip rendering off-screen items. Much simpler than JS virtual scrolling (react-window/react-virtual) and works with keyboard navigation.

**Read-only state**: Sunken background, non-interactive. Why: matches Input/Textarea read-only pattern. 2+ competitors (Spectrum, Mantine) have this.

**`alignItemWithTrigger={false}` default on Positioner**: Why: Base UI's default positions the popup so the selected item overlays the trigger (native `<select>` feel). This caused positioning issues in our layout. Setting to `false` puts the popup below the trigger (dropdown feel), which is what shadcn and most modern libraries do.

## 2026-11-21 — Type errors found by the new packages/ui typecheck (GEO-951, GEO-970 Part A)

- Ref types now match what Base UI renders: `Select.Trigger` is `HTMLButtonElement` (it was `HTMLDivElement`, but it renders a `<button>`), and `Select.ItemText` is `HTMLDivElement` (it was `HTMLSpanElement`).

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Open styling keys off `aria-expanded`, not `data-popup-open` (GEO-970 Part A)

- **Why:** Base UI sets `data-popup-open` on a **Tooltip** trigger while its tooltip shows. A tooltip on a disclosure trigger therefore faked the open look. Combobox had worked around it with its own `data-list-open`.
- **One convention now:** a trigger's open state is styled from `aria-expanded="true"`. Disclosures set it (Menu, Select, NavigationMenu and Combobox, checked in Chromium); Tooltip triggers never do.
- The trigger's accent border and the icon rotation use `aria-expanded` (`aria-expanded:border-accent`, `[[aria-expanded=true]_&]:rotate-180`). Checked: the border goes from control to accent only when open.
- `pnpm verify` passes all checks.
