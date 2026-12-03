# Tabs — Competitive Research

Researched: 2026-11-08

## Feature comparison

| Feature                   | shadcn | Mantine | Chakra | MUI | Ant | Spectrum | Ours |
| ------------------------- | ------ | ------- | ------ | --- | --- | -------- | ---- |
| Horizontal                | Yes    | Yes     | Yes    | Yes | Yes | Yes      | Yes  |
| Vertical orientation      | Yes    | Yes     | Yes    | Yes | Yes | Yes      | No   |
| Tab overflow/scroll       | No     | No      | No     | Yes | Yes | No       | No   |
| Indicator animation       | Yes    | No      | Yes    | Yes | Yes | No       | Yes  |
| Lazy loading              | No     | No      | Yes    | No  | No  | No       | No   |
| Disabled tabs             | Yes    | Yes     | Yes    | Yes | Yes | Yes      | Yes  |
| Fitted/stretch width      | No     | No      | Yes    | Yes | No  | No       | No   |
| Icon + text               | Yes    | Yes     | Yes    | Yes | Yes | Yes      | Yes  |
| Segmented control variant | No     | No      | No     | No  | No  | No       | No   |

## Must-add features

- **Vertical orientation** — multiple libraries support this
- **Tab overflow handling** — scrollable tabs for narrow containers (MUI, Ant)
- **Lazy loading** — only render active panel content (Chakra)

## Accessibility

- `role="tablist"` on Tab.List, `role="tab"` on buttons
- `aria-selected` + `aria-controls` on active tab
- `role="tabpanel"` on panel content
- Keyboard: Tab enters tablist, Arrow Left/Right navigates, Home/End jumps

## Sources

- [shadcn/ui Tabs](https://ui.shadcn.com/docs/components/radix/tabs)
- [MUI Tabs](https://mui.com/material-ui/react-tabs/)
- [Chakra Tabs](https://chakra-ui.com/docs/components/tabs)

---

## Count on a tab (GEO-976)

Researched 2026-12-03 from component source on GitHub main, plus the docs. **(unverified)** marks what I couldn't confirm.

**Only Primer has a real count API on a tab.** Carbon has a dot badge and a free-text second line. The other seven leave you to put a Badge in the label yourself, with no screen-reader handling.

| Library     | API                                                                                                          | Type               | Max                                                        | Zero                           | Screen readers                                                                              | Active / disabled                                               | Loading                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------ | ------------------ | ---------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Primer**  | `counter` on UnderlineNav.Item / UnderlinePanels.Tab                                                         | `number \| string` | none                                                       | shown (hidden only when empty) | the visible number is `aria-hidden`; a hidden `" (12)"` joins the tab's name (CounterLabel) | the counter doesn't change when active; no disabled style found | `loadingCounters` on the root: a pulsing pill (none under reduced motion), no SR text. Counters also appear in the "More" overflow menu |
| Carbon      | `secondaryLabel` (contained tabs, plain text such as "(21/25)"); `IconTab badgeIndicator` (experimental dot) | string; boolean    | BadgeIndicator caps at 999+, but Tabs doesn't pass a count | n/a                            | the secondary label is in the name; the dot needs an author-written label                   | the dot is hidden on disabled tabs                              | none                                                                                                                                    |
| Mantine     | `rightSection` / `leftSection` (ReactNode)                                                                   | —                  | —                                                          | —                              | none                                                                                        | —                                                               | —                                                                                                                                       |
| Chakra v3   | Trigger children                                                                                             | —                  | —                                                          | —                              | none                                                                                        | —                                                               | —                                                                                                                                       |
| MUI         | `label` / `icon`; Badge in the label is a community pattern (unverified)                                     | —                  | Badge `max` (unverified)                                   | Badge `showZero` (unverified)  | none                                                                                        | —                                                               | —                                                                                                                                       |
| Ant         | `items[].label` / `icon`                                                                                     | —                  | —                                                          | —                              | none                                                                                        | —                                                               | —                                                                                                                                       |
| GOV.UK      | text label only; "Do not disable tabs"                                                                       | —                  | —                                                          | —                              | written into the label                                                                      | —                                                               | —                                                                                                                                       |
| Spectrum S2 | none                                                                                                         | —                  | —                                                          | —                              | —                                                                                           | —                                                               | —                                                                                                                                       |
| shadcn      | Trigger children                                                                                             | —                  | —                                                          | —                              | none                                                                                        | the label fades with the tab (opacity-50)                       | —                                                                                                                                       |

**Southpaw today**

- **Tabs.Tab has no count.** It's Base UI's Tab with `gap-2`, so content inside it already spaces out.
- **Indicator's inline form** (GEO-964) already follows Primer:
  - the visible pill is `aria-hidden`;
  - a visually hidden `" (12)"` (or a custom `label`) joins the tab's name;
  - it uses `lib/format-count` (`max`, default 99; locale-aware; compact);
  - `showZero` is off by default;
  - `disabled` mutes it to neutral.
- **Naming clash:** Tabs already has a part called `Indicator` (the active-tab bar), so the component needs an alias inside Tabs.
- **No overflow menu:** our Tabs list scrolls (`overflow-x-auto`).
- **A gap from before this ticket:** a disabled tab uses `pointer-events-none`. That's the cursor bug fixed in Button by GEO-978, where the computed cursor stays `pointer`.

### Gaps

1. **No `count` on Tabs.Tab** (Primer `counter`).
2. **No loading state for counts** (Primer `loadingCounters`, with no screen-reader text).
3. **No max, zero rule or disabled muting on a tab count.** Only Indicator has them, and Primer has none.
4. **No richer screen-reader wording,** such as "12 unread". Indicator's `label` supports it.
