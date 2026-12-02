# Dialog — Change Log

## 2026-12-01 — `render={<Button className={fn} />}` keeps the function (GEO-958)

- **Bug:** Dialog.CloseButton has classes of its own, so Base UI's render merge joined a render element's function className into the class attribute as source text, and the element (a Button, say) never called it.
- **Fix:** `render={keepRenderClassName(render)}` (lib/keep-render-class-name), as for Tooltip.Trigger. The element calls its function with its own state, and the part's classes are added to the result.
- **Test:** lib/keep-render-class-name.test.tsx renders it with `render={<Button className={fn} />}` and checks that the function is called, its class is applied, and no source text appears. It fails on the previous code.

## 2026-11-23 — Server Components support (GEO-972)

- The implementation moved to `Dialog.parts.tsx` (`"use client"`, one named export per part). `Dialog.tsx` is now a server-safe entry that rebuilds the `Dialog` namespace and re-exports its types and helpers, so `<Dialog.…>` works from a Next.js Server Component (Base UI's pattern). Public API and import paths are unchanged.
- See `packages/ui/LOG.md` for the whole change and the guard that enforces it.

## 2026-11-11 — Full enhancement

### What changed

- Added `size` prop on Popup: sm (384px) / md (448px, default) / lg (512px) / full (viewport)
- Added `Dialog.Header` — flex container for title + close button (justify-between)
- Added `Dialog.Body` — scrollable content area (`overflow-y-auto`, use `max-h-[60vh]` for long content)
- Added `Dialog.Footer` — action buttons, responsive (full-width stacked on mobile, row on sm+)
- Added `Dialog.CloseButton` — styled X button in top-right with Phosphor X icon, accessible `aria-label="Close"`
- Footer uses `flex-col-reverse` on mobile so primary action appears first visually
- Footer targets buttons via `[data-slot=button]` and `[data-slot=dialog-close]>[data-slot=button]` for full-width
- Popup uses `flex flex-col` layout for Header/Body/Footer structure
- Mobile: non-full dialogs constrained to `max-w-[calc(100vw-2rem)]` so they don't touch edges
- Full size: removes border-radius, fills viewport
- Animation: scale + opacity entrance/exit using `--sp-scale-enter` and `--sp-duration-entrance`
- Backdrop: `bg-black/50` with opacity fade
- 9 unit tests, 5 stories (Default, Sizes, LongContent, WithForm, Themes)
- 0 a11y violations

### Why

- **Size variants**: 5/9 competitors have this. Different content needs different widths — a confirmation is sm, a form is md, a complex workflow is lg.
- **Header/Body/Footer structure**: 7/9 competitors use this pattern. Separates concerns — title area, scrollable content, sticky actions.
- **CloseButton**: 8/9 competitors have a built-in X button. Without it, consumers manually compose it every time.
- **Scrollable Body**: All competitors handle long content. `overflow-y-auto` on Body means the header and footer stay visible while content scrolls.
- **Mobile responsive footer**: Same pattern as Card — buttons stack full-width on small screens for touch targets. `flex-col-reverse` puts primary action on top (thumb-friendly).
- **Cancel button optional**: Default story uses single primary action since the X close button handles dismissal. Stories with two actions (Terms, confirmations) show the two-button pattern.

### Considered and rejected

- **Nested dialogs**: 4/9 support this. Base UI handles it natively — no additional work needed from us. Documented as supported but no dedicated story (complex to demonstrate).
- **Non-modal option**: 2/9 (Base UI, Radix). Base UI supports via `modal` prop. Niche use case — not worth a dedicated prop.
- **Draggable**: 0/9 competitors. Skip.
- **Dividers between sections**: Not a widespread pattern. Consumers can use Separator component inside Body if needed.
- **Destructive variant**: Belongs on AlertDialog (GEO-916), not Dialog. Dialog is for general-purpose modals.

## 2026-11-21 — Function `className` is no longer dropped (GEO-958, GEO-970 Part A)

- Base UI types `className` as `string | (state) => string`. `cn()` (clsx) silently ignores functions, so a consumer's state-function `className` was lost.
- Every `className={cn(…, className)}` here is now `mergeClassName(cn(…), className)` (`lib/merge-class-name.ts`). A string gives exactly the same output as before: the consumer `className` was always the last argument, and tailwind-merge is idempotent. A function now merges per state.
- Tests: `lib/merge-class-name.test.tsx`, one or more real components per family. The new packages/ui typecheck (GEO-951) found every place a function reached a plain element.

## 2026-11-21 — Phone inset survives the size classes (GEO-970 Part A, George)

- **Bug:** the popup had `w-full` plus `max-w-[calc(100vw-2rem)]` (the phone inset), followed by the size's `max-w-sm|md|lg`. tailwind-merge treats both as the same `max-w` utility and kept only the size, so on phones **every size touched both screen edges**.
- **Fix:** the inset moves to width, `w-[calc(100%-2rem)]` (the popup is fixed, so % is the viewport). The size's `max-w-*` still caps it on larger screens. `size="full"` keeps `w-full` / `w-screen`, edge to edge.
- **Measured in Chromium:**

  | Viewport           | sm                        | md                        | lg                        |
  | ------------------ | ------------------------- | ------------------------- | ------------------------- |
  | 375px, before      | 0px gaps, 375px wide      | 0px gaps, 375px wide      | 0px gaps, 375px wide      |
  | 375px, after       | **16px gaps, 343px wide** | **16px gaps, 343px wide** | **16px gaps, 343px wide** |
  | 1024px (unchanged) | 384px                     | 448px                     | 512px                     |

- **AlertDialog** was checked too and isn't affected: it uses `max-w-[calc(100vw-2rem)] sm:max-w-sm`, and the `sm:` modifier keeps the two separate. It's already 343px with 16px gaps at 375px, and 384px at 1024px.
- **Tests:** each size keeps both `w-[calc(100%-2rem)]` and `max-w-{size}`; `full` has `w-screen` and no inset.
