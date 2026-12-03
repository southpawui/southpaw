# Tabs — Change Log

## 2026-12-03 — Sign-off (GEO-976)

George signed off ("sign off 976"). The coordinator checked it in Chromium:

- all 7 stories are clean;
- the accessibility tree reads "Inbox (12)", "Archive (1,240)", "Drafts" and "Inbox (loading)";
- the disabled tab shows `not-allowed` with no hover change;
- the skeleton has no animation under reduced motion;
- the screenshots are right in all 3 themes.

**/improve (scoped), one finding, fixed:** a dead prop. Tabs passed `data-slot="tabs-count"` to the count's Indicator, but Indicator sets its own `data-slot="indicator"` after the spread, so it never reached the DOM. Removed. Find the count with `[data-slot=indicator]` inside the tab; the loading placeholder is `[data-slot=tabs-count-loading]`.

**Commits:** `fix(tabs)` (the disabled cursor), then `feat(tabs)` (count and `loadingCounts`).

## 2026-12-03 — Count on a tab, and the disabled cursor (GEO-976)

George approved 1a, 2a, 3a, 4a and 6a ("976 all a"). The research is in RESEARCH.md › "Count on a tab (GEO-976)".

**Count**

1. **`count` on Tabs.Tab** renders Indicator's inline form after the label.
   - **Import:** aliased `CountIndicator`, because Tabs has its own `Indicator` part (the active bar).
   - **Screen readers:** the visible pill is `aria-hidden`, and a visually hidden " (12)" joins the tab's name (Primer's CounterLabel pattern).
   - **Formatting:** it uses `lib/format-count`: 99+, locale grouping.
   - **`countProps`** passes anything else Indicator takes: a `label` read instead of the number (for example `(n) => \`${n} unread\``), `max`, `format="compact"`, `showZero`and`tone`.
2. **Zero** is hidden by default (Indicator's default); `showZero` shows it.
3. **A neutral pill,** the same on the active tab (Primer), since the active tab already gets accent text. On a disabled tab it gets Indicator's `disabled`.
   - Neutral is already its tone, so the visible muting comes from the tab's own disabled opacity. The whole tab fades, pill included.
4. **`loadingCounts` on Tabs.List** (Primer `loadingCounters`).
   - Every tab with a `count` shows a 24×20px Skeleton pill instead, so the tabs don't shift when the counts arrive.
   - Its name reads "Inbox (loading)", which Primer doesn't do. The word is translatable through `loadingCountsLabel`.
   - It doesn't pulse under reduced motion. Skeleton's own default there is a slow pulse, so the count's skeleton overrides it with `motion-reduce:[animation:none]`.

**Disabled cursor (6a, a separate `fix(tabs)` commit)**

- **Before,** a disabled tab used `pointer-events: none`. The computed cursor stayed `pointer`, and the pointer showed whatever was underneath (the bug GEO-978 fixed in Button).
- **Now** it's `data-[disabled]:cursor-not-allowed`, and hover is `not-data-[disabled]:hover:text-fg-default`. Base UI still won't select a disabled tab.

**Chromium**

- **Accessibility tree:** "Inbox (12)", "Sent (3)", "Archive (1,240)" (the pill shows "99+"), "Drafts" (0 hidden), "Spam (4)". While loading, "Inbox (loading)".
- **Pill:** `rgb(61,75,99)` with white text, 20px, identical on the active and inactive tabs.
- **Disabled tab:** cursor `not-allowed`, and its colour doesn't change on hover.
- **Loading skeleton:** 24×20px with a full radius. It runs `sp-skeleton-pulse` normally and `animation: none` under reduced motion.
- **jsdom vs Chromium:** jsdom drops the space before "(" when it joins the label and the count (both are flex items), so the tests allow either. Chromium reads "Inbox (12)".

**Stories**

- **New States story:** plain tabs (active, default, disabled), with counts, and with counts loading.
- **New Counts story:** a `label` function, compact format, `showZero`.
- **Themes:** the counts and loading rows in each theme.
- Tabs had no States story before.

**Tests:** 9 new:

- the name and a hidden pill;
- `label`;
- 99+ with the real number read;
- zero, and `showZero`;
- the same pill when active;
- muted when disabled;
- loading, with translation and no reduced-motion pulse;
- loading leaving count-less tabs alone;
- the disabled cursor.

## 2026-12-03 — Disabled tab: not-allowed cursor, no hover (GEO-976 6a)

- **Before:** a disabled tab used `pointer-events: none`. The computed cursor stayed `pointer`, and the pointer showed whatever was underneath (the bug GEO-978 fixed in Button).
- **Now:** `data-[disabled]:cursor-not-allowed`, and hover only when enabled (`not-data-[disabled]:hover:text-fg-default`). Base UI still won't select a disabled tab.
- **Chromium:** cursor `not-allowed`, and the colour doesn't change on hover.
- **Test:** the classes, and no `pointer-events-none`.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `Tabs.parts.tsx` (`"use client"`, one named export per part). `Tabs.tsx` is now a server-safe entry that rebuilds the `Tabs` namespace and re-exports its types and helpers, so `<Tabs.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-21 — Selected tab style now applies (GEO-970)

- **Bug:** the selected style used `data-[selected]`, but Base UI 1.9 marks the selected tab with `data-active`. The accent colour and semibold weight never applied, so without `<Tabs.Indicator />` nothing showed which tab was selected. The fix is `data-[active]:text-accent data-[active]:font-semibold`.
- **Checked with Playwright** in light, dark and high contrast. Before, the selected tab had the same muted colour and weight 500 as the others. After, it has the accent colour at weight 600. A new test pins `data-active` on the selected tab, so a Base UI rename would fail loudly.
- **Not changed: `scrollbar-none`.** The GEO-939 research said it was undefined, but Tailwind 4.3.4 ships it as `scrollbar-width: none`. Computed styles confirm the list's scrollbar is already hidden, so it stays.

## 2026-11-10 — Full enhancement

### What changed

- Added vertical orientation support via `orientation="vertical"` on Root (6/8 competitors)
- Root switches between `flex-col` (horizontal) and `flex-row` (vertical)
- List border adapts: bottom border (horizontal), right border (vertical)
- Indicator adapts: bottom bar (horizontal), right bar (vertical)
- Panel spacing adapts: `mt-4` (horizontal), `ml-4` (vertical)
- Added overflow scroll on List (`overflow-x-auto scrollbar-none`) for narrow containers (MUI, Ant — 2/8)
- Tab gets `shrink-0` to prevent text wrapping in scrollable tabs
- Tab gets `gap-2` for icon + text composition
- Fixed hardcoded `text-neutral-600` in stories to `text-fg-muted`
- All orientation-aware styles use `[[data-orientation=*]_&]` CSS selectors
- 8 unit tests, 5 stories (Default, WithIcons, Vertical, Disabled, Themes)
- Themes shows icons, active/disabled states across light/dark/high-contrast
- 0 a11y violations

### Why

- **Vertical orientation**: 6/8 competitors support this. Essential for settings pages, sidebar navigation. Base UI's Tab component already supports `orientation` prop — we just needed to wire up the CSS.
- **Overflow scroll**: MUI and Ant (2/8). When there are many tabs, narrow containers clip them. `overflow-x-auto` with `scrollbar-none` provides scroll without visible scrollbar (touchpad/drag to scroll).
- **Data-orientation selectors**: Instead of passing orientation as a prop to each sub-component, we use CSS attribute selectors targeting the Root's `data-orientation`. One prop on Root, all children adapt automatically.

### Considered and rejected

- **Lazy loading**: Only Chakra (1/8). Doesn't meet 2+ threshold. Base UI renders all panels anyway — lazy loading would require custom keepMounted logic.
- **Fitted/stretch width**: Chakra, MUI (2/8). Achievable with `className="w-full [&>button]:flex-1"` on List — doesn't need a dedicated prop.
- **Segmented control variant**: 0/8 competitors have this on Tabs. It's a separate pattern better suited to ToggleGroup.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.
