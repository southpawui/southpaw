# SizeProvider — Change Log

## 2026-12-02 — Sign-off (GEO-989)

George signed off GEO-989 ("sign off 989"). The coordinator checked it in Chromium: 173 stories, no errors, no duplicate IDs, and the right cascade heights and fonts for every control.

**Rebased** onto GEO-958 (`geo-958-function-classname` @ fccceec).

- `combobox-shared` merged cleanly.
- Combobox.test.tsx kept both sides. Git had treated GEO-958's closing `});` lines as shared, so I restored them by hand.
- Select/LOG.md kept both entries (GEO-990's story fix is not part of this ticket).
- I added no `cn(…, className)` calls, so GEO-958's stricter `cn` typechecks.

**/improve (scoped), two findings, both fixed**

1. **Test gap:** an unsized ToggleGroup inside a sized Form wasn't covered. A new ToggleGroup test checks that its Toggles take the Form's size and that a sized group wins.
2. **Docs gap:** portals inherit the size (React context crosses them, as in Ant). This is now documented above. Internal Buttons that need a fixed size already set one.

**Checks after the rebase**

- **`pnpm test`:** exit 0, 1628 passed across 64 files.
- **typecheck, lint:** both exit 0, and eslint and prettier are clean on the changed files.
- **`pnpm verify`:** passes for sizeprovider, numberfield, otpfield, slider, combobox, autocomplete, button, toggle and togglegroup.
  - The only flags are inconclusives already documented elsewhere: ToggleGroup's indicator contrast (GEO-974), Autocomplete's `<mark>` contrast, and Combobox's RTL `aria-valid-attr-value`.
  - **Load interference:** the first runs failed on screenshot and browser timeouts while an orphaned esbuild from another project held the machine at a load of about 21–30. After it was killed (load about 3–5), every component passed. One Combobox Default "a11y audit error" was a cold start: it passed on its own (26 passes) and on the re-run.

## 2026-11-29 — New component (GEO-989)

George approved this as "sizes all a", 5a (2026-11-29): a public app-wide default size, like Ant's ConfigProvider `componentSize` and Mantine's theme `defaultProps`.

- **API:** `<SizeProvider size="sm|md|lg">`. It wraps `ControlSizeProvider` from `lib/control-size.tsx` and renders no element.
- **Why a component:** the package only exports `components/*`, so the lib provider isn't public.
- **Precedence:** the nearest sized container wins: an inner SizeProvider, Form.Root, Field.Root or ButtonGroup. A control's own `size` wins over everything.
- **Who reads it:** Input, NumberField, Combobox, Autocomplete, OTPField, Slider, Button and Toggle. Select and Textarea follow in GEO-990 and GEO-991.
- **RSC:** a `"use client"` module with a single export (no namespace, so no parts split). The GEO-972 guard passes.
- **Tests:** 6:
  - controls inside take the size;
  - no element is rendered;
  - nearest wins (Form, Field, prop);
  - an inner provider wins;
  - SSR;
  - the directive.
- **Stories:**
  - Default: a profile form at lg.
  - "Nearest wins".
  - States: default, valid, error and disabled at sm, md and lg.
  - Density: each size in compact, default and comfortable.
  - Themes: every state at every size in light, dark and high-contrast.

- **Portals inherit the size.** React context passes through portals, so a Dialog, Popover or Combobox full-screen sheet opened inside a sized container takes that size too. The same goes for any Button in it that doesn't set its own size. Ant's SizeContext behaves the same way. Internal Buttons that need a fixed size set one; I checked Toast, Slider, Accordion, DescriptionList, CopyButton and the Input password toggle.

### Considered and rejected

- **Sizing non-control components** (George, "sizes all a", 6 rejected). Ant's ConfigProvider size also reaches Table, Tabs, Card, Pagination and others. Our app-wide axis for that is density (`data-density`), which already reaches every component. SizeProvider is only for control sizes.
- **Resetting size in a nested container** (Spectrum S2's nested Form resets to M). Ours inherits like Ant: an unsized container passes on what's above it, which is less surprising when a Form sits inside a sized panel.
- **Sizes for Checkbox, Switch and RadioGroup** are a feature, not part of the cascade. That's GEO-995.
