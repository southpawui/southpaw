# Autocomplete — Change Log

## 2026-12-05 — The Field label points at the input (GEO-994)

- The same fix as Combobox: they share `createInput`. The Input registers its id with the Field, so the label's `for` matches and clicking it focuses the input. See Combobox/LOG.md.

## 2026-12-05 — Flaky "Try again" test: suite-wide timeouts (GEO-977)

"error offers Try again without changing the text" sometimes failed under full-suite load. It timed out at 5.2s, just past Vitest's 5s default. It already waits on the real condition (`findByText` for the error), so there's no logic race; it was only slow.

- **Fix (George, 2a):** suite-wide. `testTimeout` is now 15s (`vitest.config.ts`) and Testing Library's `asyncUtilTimeout` 3s (`vitest.setup.ts`).
- **Not changed:** the test file and the component.

## 2026-12-02 — Warning state from the Field (GEO-955)

George approved 1a–8a ("955 all a"). Validation-driven warnings (9a) are GEO-999.

- **`warning` now defaults to the Field's.** As with size (GEO-989), the Field usually sits inside the Root, so the Input reports the warning it sees.
  - The Root resolves: its own prop, then the reported warning, then the Field above.
  - There's none while disabled or read-only.
- **Stories:** the warning states use `Field.Root warning` and Field.Warning.
- **Tests:** in `lib/field-warning.test.tsx`, for a Field inside the Root. It fails without the report.
- **Sign-off:** 2 tests in `Autocomplete.test.tsx` ("Autocomplete warning (GEO-955)"), so this commit carries its own. The cross-control checks stay in `lib/field-warning.test.tsx`.

## 2026-12-02 — 16px with a touch pointer, so iOS doesn't zoom on focus (GEO-992)

iPhone Safari zooms the page into a focused field whose text is under 16px. George chose sizing by pointer type ("ios c"): `pointer-coarse:text-base`, so 16px when the primary pointer is coarse (every iPhone, portrait and landscape), and 14px with a mouse or trackpad (desktop unchanged). Research, decision and measurements: `packages/ui/RESEARCH-ios-focus-zoom.md`.

- **Changed:** shares Combobox's control (combobox-shared.tsx), so the input is 16px on touch at `sm` and `md`.
- **Test:** the control carries the class. Fails without the change.

## 2026-11-29 — A state-function className is kept (GEO-958)

Shares Combobox's code (combobox-shared.tsx); see Combobox/LOG.md for the same fixes: Input `controlProps`, `positionerProps`, `scrollAreaProps` and its `viewportProps`, and the full-screen input's className.

Autocomplete is built together with Combobox (GEO-934) and shares its styling module. The full history and decisions are in [Combobox/LOG.md](../Combobox/LOG.md). Entries here cover only what is specific to Autocomplete.

## 2026-11-29 — Takes a container's size (GEO-989)

- **Change:** the Root resolves `size` as: its prop, then the size the Input reports, then what the Root inherited, then md.
- **Why the Input reports its size.** The Field usually sits _inside_ the Root (`<Root><Field.Root size="sm"><Input/>`), so the Root can't see it. The Input calls `useReportControlSize(ctx.reportSize)` (lib), and the Root uses that ahead of its own inherited size. That way the portalled list matches the input.
  - A Field between the Root and the Input is nearer than anything above the Root, so nearest-wins still holds.
  - It uses a layout effect, so there's no flash on the client. On the server the first render uses the inherited size.
- **Precedence.** Its own `size` wins. Otherwise the **nearest** Form.Root, Field.Root, ButtonGroup or SizeProvider that sets one decides, then md (George, GEO-954 precedence a). `lib/control-size.tsx` and its RESEARCH explain the shared approach.
- **Decisions:** George approved scope as "sizes all a" (2026-11-29).
- **Shared file (combobox-shared, also edited by L4's GEO-958):** three small edits. An optional `reportSize` field on the context type, the `useReportControlSize` call in the Input, and its import.
- **Tests:** 4 cascade tests:
  - Form, on the control and the popup;
  - a Field inside the Root, on the control and the popup. This one fails without the report.
  - the prop over the Field and Form;
  - SizeProvider.
- **Story:** "Size cascade". In Chromium the controls are lg 48, sm 32 and md 40px. When opened, the popup's `data-size` matches, and its rows are 40, 28 and 32px.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `Autocomplete.parts.tsx` (`"use client"`, one named export per part). `Autocomplete.tsx` is now a server-safe entry that rebuilds the `Autocomplete` namespace and re-exports its types and helpers, so `<Autocomplete.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-21 — Warning state now uses the `--sp-warning` token (GEO-970)

The warning border was written as `border-[var(--sp-warning,var(--sp-fg-default))]`, which fell back to a dark border while the token was still on another branch (PR #44). The token is on the base now, so the state uses the `border-warning` utility and the fallback is gone. It comes from `controlClasses` in the shared Combobox module. The "Amber arrives at the restack" note in the story is gone. Checked with Playwright: the border is `#b45309` in light, `#fcd34d` in dark and `#7a4100` in high contrast, the same as the token.

## 2026-11-18 — Signed off; /improve findings fixed

- Fixed with Combobox (details in Combobox/LOG.md):
  - `filter={null}` is honoured.
  - `submitOnEnter` skips "Try again" and respects a consumer's `preventDefault()`.
  - Retry is recorded on pointer press.
  - `autoSelectOnBlur` skips disabled options.
  - The full-screen input keeps its handlers.
  - Node errors are announced.
  - Composed options respect `minLength` and `error`.
  - Match marks use `autocomplete-match`.
- Themes shows the error row.
- 18 unit tests.

## 2026-11-16 — Tooltips (awaiting George's review)

- The clear button ("Clear") and the optional chevron ("Show options") get label-mode tooltips through the shared Input. Details are in Combobox/LOG.md.
- `verify autocomplete` passes. One inconclusive, `color-contrast` on `<mark>` in highlighted rows (the bar's pseudo-element), was measured manually.

## 2026-11-16 — Implementation (awaiting George's review)

- Rebuilt on the shared module in `Combobox/combobox-shared.tsx`: same control, popup, rows, states, sizes, async, virtualization, status and full-screen behaviour as Combobox. Details and checks are in Combobox/LOG.md.
- **Specific to Autocomplete:**
  - No chevron by default (`showTrigger` adds it) and no selection indicator.
  - `submitOnEnter` submits the form after Base UI fills the input (Chakra `alwaysSubmitOnEnter`).
  - "Try again" keeps the typed text: the sentinel's string value is the current input.
  - `autoSelectOnBlur` fills the input with the highlighted suggestion.
- **Stories:** Default, InlineCompletion (`mode="both"` with `matchFrom="start"`; `mode="inline"` cycles through items without filtering, which is Base UI's documented behaviour), Items, Async (debounced, minLength 2, "error" fails), SubmitOnEnter, Command palette (inline list in a Dialog; link items), Grid (emoji), Virtualized (5,000), Behaviour, Sizes, States, Density, Themes.
- 14 unit tests.

## 2026-11-16 — Research redone (GEO-934), awaiting George's approval

- RESEARCH.md now points to the shared analysis in `Combobox/RESEARCH.md` and lists what differs: free text, inline completion, command palette, grid, submit on Enter.
- No code changes yet.
