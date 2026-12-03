# Input — Change Log

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **`warning`** (its own prop, else the Field.Root's) gives an amber border and sets `data-warning`.
  - It outranks `valid`: no success border or check.
  - Invalid outranks it on the border.
  - A disabled or read-only control shows none.
- The message is Field.Warning.
- **Hover** keeps the amber (`hover:border-warning`). A control disabled by a `<fieldset>` drops it (`has-[:disabled]:border-border-control`).
- **Applies to** Input.Phone, Input.Card and Input.Password, through the shared core.
- **Stories:** States and Themes gain a warning row (every variant × size), each with a Field.Warning.
- **Tests:** in `lib/field-warning.test.tsx`:
  - from the Field, including Input.Password;
  - the prop winning both ways;
  - disabled and read-only;
  - outranking valid;
  - invalid outranking it, with no `aria-invalid` for warning alone.
- **Sign-off:** 3 tests in `Input.test.tsx` ("Input warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-12-02 — 16px with a touch pointer, so iOS doesn't zoom on focus (GEO-992)

iPhone Safari zooms the page into a focused field whose text is under 16px. George chose sizing by pointer type ("ios c"): `pointer-coarse:text-base`, so 16px when the primary pointer is coarse (every iPhone, portrait and landscape), and 14px with a mouse or trackpad (desktop unchanged). Research, decision and measurements: `packages/ui/RESEARCH-ios-focus-zoom.md`.

- **Changed:** sizes `sm` and `md`, on the input group (every variant's field inherits it: Phone, Card and Password). `lg` was already 16px.
- **Test:** sm, md and Password carry the class, and lg doesn't need it. Fails without the change.

## 2026-11-29 — Phone and Card keep their width with a consumer className (GEO-958)

- **Bug:** Input.Phone set `className="sm:max-w-64"` and Input.Card its field width (`sm:max-w-56`, `-28`, `-20`) _before_ spreading `{...props}`. So any consumer `className`, even `mb-2`, replaced the width instead of adding to it.
- **Fix:** `className` is destructured and merged after the spread (`cn(width, className)`). A consumer width still wins through tailwind-merge.
- **No function className here:** Input's `className` is typed `string` on purpose (it styles the outer input group), so GEO-958's function case can't reach it. The new `cn` type guard confirms it.
- **Tests:** Phone and each Card field keep their width plus the consumer's class (both fail on the previous code), and a consumer width still overrides.

## 2026-11-29 — Sign-off (GEO-954)

George signed off Input sizes ("sign off input, a").

**Precedence (a): the nearest sized container wins.**

- **Problem with the first build.** Its fixed order (prop → Field → Form → ButtonGroup) meant `<Form size="sm"><ButtonGroup size="lg"><Input/><Button/>` gave a 32px Input beside 48px Buttons, the same mismatch the ButtonGroup change was meant to fix.
- **New approach.** `ControlSizeContext` now holds one value. Form.Root, Field.Root and ButtonGroup.Root each wrap their children in `ControlSizeProvider size={size}`, which passes on the inherited value when `size` is unset. Input calls `useControlSize(prop)`.
  - Input no longer reads `ButtonGroupContext`.
  - ButtonGroup's change is the provider: an import and a wrapper.
- The lib file is now `control-size.tsx`, because the provider is JSX. It's still `"use client"`.

**Rebased** onto GEO-979 (`geo-979-fix-form-reset` @ 4ced54b). Form/LOG.md kept both entries.

**/improve (scoped to this change), one finding: the phone code picker ignored Field-level disabled.**

- **Cause.** Its classes keyed off Input.Phone's own `disabled` prop. Inside a disabled Field.Root or `<fieldset>`, Base UI disabled the trigger, but it kept `hover:bg` and had no `not-allowed` cursor.
- **Chromium before:** the cursor was `pointer`, and hovering changed the background to `rgba(0,0,0,0.04)`.
- **Fix:** the classes now use Base UI's `data-disabled`: `not-data-[disabled]:hover:bg-…` and `data-[disabled]:cursor-not-allowed`. I dropped `pointer-events-none` so the cursor shows, as in Button (GEO-978).
- **Chromium after:** disabled shows `not-allowed` and no hover change, and enabled keeps its hover.
- **Tests:** 2 regression tests.

**Rejected or out of scope**

- **Button inside a sized Form doesn't take the Form's size.** Button keeps reading ButtonGroupContext only; adopting the shared context is GEO-989's scope.
- **The Select inside Input.Phone still takes part in Field validation state.** That predates this change, and nothing here makes it worse.

**Checks after the rebase**

- **`pnpm test`:** exit 0, 1562 passed across 61 files.
- **`pnpm typecheck`:** passed (3 tasks).
- **Lint:** `pnpm lint` passes, plus eslint and prettier on the changed ui files.
- **`pnpm verify`:** input, field, form and buttongroup all pass.
  - Form's Reset story keeps 3 colour-contrast inconclusives from GEO-979, already documented there (ToggleGroup's `::before` indicator).
  - The first form run hit an "a11y audit error" on UnsavedChanges. That story passes on its own (22 passes) and on the re-run.
- **Chromium:** in "Size cascade", the inputs are lg 48px, sm 32px and md 40px. The ButtonGroup row's Input is 32px, matching its Button with a top delta of 0, and it's labelled "Search".

**Story.** "Size cascade" (Form) adds a Field holding an attached `ButtonGroup size="sm"`, inside the lg Form, to show that the nearest container wins.

## 2026-11-28 — Sizes sm/md/lg (GEO-954)

George approved all seven decisions in RESEARCH.md › "Sizes (GEO-954)" ("input all a").

**Size**

- **`size` sm/md/lg, default md**, on Input, Input.Password, Input.Phone and Input.Card. It's built the same way as NumberField:
  - `--sp-input-height` on the group maps to the density-aware `--sp-control-height-sm/(md)/-lg`;
  - lg bumps the text to `text-base`;
  - padding is unchanged;
  - `data-size` is set on the group.
- **The input and addons inherit the group's text size.** `text-sm` came off the input element, `addonClasses` and the phone code.
- **`htmlSize`** passes the native `size` attribute (character width), now that `size` is the visual size (Chakra `htmlSize`, Mantine `inputSize`).

**Inner controls**

- The password toggle and the phone code trigger and static code follow the box: `max(24px, height − 8px)`.
- The 24px floor is WCAG 2.5.8. At compact sm the box is 28px, so `height − 8px` would be a 20px target, and the spacing exception doesn't apply because the input sits right beside it. The inset drops to 0 there instead.
- The valid check is no longer a fixed 16px: it uses `--sp-control-icon`, like the other addon icons.

**Defaults from containers.** The precedence is the prop, then the **nearest** container that sets a `size` (Form.Root, Field.Root or ButtonGroup), then md. Every container passes its size through `lib/control-size.tsx` (`ControlSizeContext`, `ControlSizeProvider`, `useControlSize`); one without a `size` passes on what it inherited. Superseded at sign-off: see the sign-off entry for why the first order (prop → Field → Form → ButtonGroup) changed.

- This fixes a mismatch: in `<ButtonGroup size="lg">`, the Buttons were 48px and an attached Input 40px.

**Chromium**

- **Heights.** Every density × size gives the token height:

  | Density     | sm  | md  | lg  |
  | ----------- | --- | --- | --- |
  | compact     | 28  | 32  | 40  |
  | default     | 32  | 40  | 48  |
  | comfortable | 40  | 48  | 56  |

- **Text** is 14 / 14 / 16px.
- **Inner controls.** Every inner element is centred in the box (rect delta 0 across 663 elements in Sizes, Density, States, Themes and Custom), and every one is ≥ 24×24.
- **Cascade routes.** Form lg → 48px, Field sm → 32px, prop md → 40px. In ButtonGroup sm/md/lg, the Input and Button heights and tops are equal. Labels stay 14px.

**Stories**

- **States and Themes** now show every state (default, valid, error, disabled) at every size for every variant: email, currency with prepend, Phone, Card and Password. Every field is in a Field.Root with a label, and error fields have a Field.Error.
- **New Sizes story.**
- **Density** shows every size in each density.
- **Custom's button addons** use `--sp-input-height`, so they follow the size.
- **Elsewhere:** the cascade story is Form's "Size cascade", and the ButtonGroup fix is ButtonGroup's "Size with an Input".

**Tests:** 14 new, covering:

- token and text per size;
- inherited text;
- `htmlSize`;
- Password, Phone and Card sizes and inner controls;
- the valid icon;

The cascade tests are in `lib/control-size.test.tsx`.

### Considered and rejected

- **Labels and help text scaling with size** (Mantine, Spectrum). Label size is hierarchy, not control size: GOV.UK, Ant, MUI, Carbon, Chakra and Primer keep it fixed (decision 5a).
- **xs / xl sizes** (Mantine, Chakra, Carbon). The tokens only define three heights, and density already gives 28–56px.
- **Scaling addon icons with size.** Icons follow `--sp-control-icon` (density), as in Button, NumberField and Combobox.
- **`calc(height − 8px)` with no floor** (the first build). It made a 20px target at compact sm, and the measurement caught it.

## 2026-11-28 — Input.Phone in a Field: the code picker gets its own id (GEO-954)

- **Problem.** Inside a Field.Root, the country-code Select and the number input both took the Field's control id, so the page had a duplicate id. This was the known Base UI limitation and the TODO in PhoneCodeSelect.
- **Fix.** The Select now sits in its own Base UI `LabelableProvider` (`@base-ui/react/internals/labelable-provider`, a public export path). It gets its own id, and the Field label stays on the number input.
- **Verify.** `pnpm verify` was failing on this in Input Purpose and Restrictions and in Field OptionalFields. It now passes.
- **Test.** "the code picker and the number input have different ids; the label names the number". It fails without the provider.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `Input.parts.tsx` (`"use client"`, one named export per part). `Input.tsx` is now a server-safe entry that rebuilds the `Input` namespace and re-exports its types and helpers, so `<Input.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-07

### Initial styling (Phase 1) — ff665ba

Styled Input with token system.

## 2026-11-08

### Full enhancement (GEO-897) — 90cc489

**Purpose system (14 types)**: Auto-sets width, type, autocomplete, inputMode, placeholder based on semantic purpose (e.g. `purpose="email"`). Why: Baymard Institute research shows field width should hint at expected input length. Purpose encodes this knowledge so consumers don't need to remember which attributes to set for each input type.

**Compound sub-components (Input.Phone, Input.Card, Input.Password)**: All live in one file with utility functions extracted to `lib/input/`. Why: user preferred the shadcn approach — `import { Input } from "..."` and use `Input.Phone` etc. Keeps the import simple. Initially we had separate files but consolidated after user feedback that it felt fragmented.

**Phone formatting via react-phone-number-input + libphonenumber-js**: We tried building from scratch (failed), then libphonenumber-js directly (edge cases), finally settled on react-phone-number-input. Why: battle-tested library handles the hundreds of country format edge cases we can't.

**Card formatting via imask**: Initially didn't use imask — user asked why and insisted. Why: imask handles cursor positioning during masked input, which is notoriously hard to do correctly.

**Prepend/append addon system**: Three-tier padding based on content type (string=12px, icon=10px, Button=2px). Why: different content types need different visual weight. A text prefix like "https://" needs more breathing room than an icon button.

**Valid state**: Green border + checkmark icon. Why: mirrors error state but for success. Ant Design and Carbon both have this. Gives forms positive feedback.

### Known limitation documented (GEO-902) — 49c1c73

Base UI Field context propagates IDs to nested Select controls, causing duplicate IDs when PhoneCodeSelect is inside a Field. Why: Base UI's Select trigger inherits the Field's control ID automatically. We can't override it. Documented as TODO for Base UI upstream fix.

## 2026-11-21 — Type errors found by the new packages/ui typecheck (GEO-951, GEO-970 Part A)

- Change handlers are typed with Base UI's event (`InputChangeEvent`), not a plain React change event.
- The phone country select adapts Base UI's `onValueChange(value | null, details)` to the `(code)` callback and ignores `null`.
- No behaviour change.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- **Type narrowed:** `InputProps.className` is now `string`. It lands on the outer input group `<div>`, where Base UI's input state doesn't exist, so a function never worked there. Style states with the group's data attributes or `has-[]`.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Command-palette story uses Kbd (GEO-970 Part A)

- The Custom story's hand-styled `<kbd><CommandIcon/>K</kbd>` append is now `<Kbd keys="Mod+K" size="sm" variant="subtle" />`. It's platform-aware (⌘K on Apple, Ctrl+K elsewhere) and has a spoken name ("command k"). The unused `CommandIcon` import is removed.
- `pnpm verify input` fails only on the pre-existing Input.Phone duplicate IDs.
