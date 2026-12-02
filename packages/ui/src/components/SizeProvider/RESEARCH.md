# SizeProvider — Research

Researched 2026-11-29 for GEO-989. The full 9-library comparison of container sizes is in `../../lib/control-size.RESEARCH.md`.

## Summary

| Library                | App-wide default size                                             | Nested                             |
| ---------------------- | ----------------------------------------------------------------- | ---------------------------------- |
| Ant                    | `ConfigProvider componentSize` (and `Form size`, `Space.Compact`) | an unsized inner provider inherits |
| Mantine                | theme `components.Input.defaultProps.size`                        | n/a (theme)                        |
| Chakra v3              | recipe `defaultVariants.size` (theme)                             | n/a                                |
| MUI                    | theme `components.MuiX.defaultProps` (per component)              | n/a                                |
| Spectrum S2            | none app-wide; `<Form size>`                                      | a nested Form resets to M          |
| Carbon                 | `<Layout size>` (CSS class, nearest wins)                         | nearest wins                       |
| shadcn, Primer, GOV.UK | none                                                              | —                                  |

## What we built

A component, `SizeProvider`, rather than a theme setting, because Southpaw has no runtime theme object. Like Ant and Carbon, the nearest sized container wins, and an unsized container inherits.
