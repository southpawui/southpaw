# iOS focus zoom: research (GEO-992)

On iPhone, Safari zooms the page into a text control when it gets focus, if the control's text is under 16px. Southpaw's controls were 14px at sizes `sm` and `md`, so tapping into almost any field zoomed the page.

**Decision (George, 2026-12-02: "ios c"):** 16px text whenever the primary pointer is coarse (`pointer-coarse:text-base`, which is `@media (pointer: coarse)`), and 14px with a mouse or trackpad. The Select trigger is included so it matches an Input beside it. Size `lg` is already 16px.

## How iOS decides to zoom

From WebKit's source ([WKWebViewIOS.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/API/ios/WKWebViewIOS.mm), [WKContentViewInteraction.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/ios/WKContentViewInteraction.mm), [WebPageIOS.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/WebProcess/WebPage/ios/WebPageIOS.mm)):

- **Zoom scale.** The target scale is `16 / font-size`, where font-size is the computed size (CSS transforms don't change it). The page's own minimum and maximum scale cap it, and WebKit skips the zoom when it would change the scale by less than 10%. So 14px zooms and 16px doesn't. Treat 16px as the rule, because the 10% margin is an implementation detail.
- **Which elements.** Input, textarea, select and contenteditable all go through the same path.
- **Which devices.** iPhone only. Full-screen iPad Safari never zooms on focus. iPad Split View may count as compact, but that's unverified.
- **Viewport meta.** `maximum-scale=1` or `user-scalable=no` stops the zoom, and iOS 10+ still allows pinch zoom. But Android Chrome honours those values and blocks pinch zoom, which fails WCAG 1.4.4 (Resize Text). Rejected.

## How the nine libraries handle it

| Library         | Touch / small screens | Desktop | Technique                                                                                                                                            | Source                                                                                                                                                                                                                                                             |
| --------------- | --------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| shadcn/ui       | 16px                  | 14px    | `text-base md:text-sm` on Input, Textarea and the Combobox chips input. Its Select trigger and OTP still zoom (an open PR fixes Select).             | [input.tsx](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/input.tsx), [#6823](https://github.com/shadcn-ui/ui/issues/6823), [#10889](https://github.com/shadcn-ui/ui/pull/10889), [#12088](https://github.com/shadcn-ui/ui/pull/12088) |
| Mantine         | 14px                  | 14px    | Nothing. Its help page suggests `size="md"` or `user-scalable=no`.                                                                                   | [help.mantine.dev](https://help.mantine.dev/q/browser-zooms-on-focus)                                                                                                                                                                                              |
| Chakra v3       | 14px                  | 14px    | Nothing in the input recipe.                                                                                                                         | [input.ts](https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/recipes/input.ts)                                                                                                                                                             |
| MUI             | 16px                  | 16px    | Fixed `body1` (16px) on InputBase, so every field.                                                                                                   | [InputBase.js](https://github.com/mui/material-ui/blob/master/packages/mui-material/src/InputBase/InputBase.js)                                                                                                                                                    |
| Ant Design      | 14px                  | 14px    | Nothing.                                                                                                                                             | [input/style/token.ts](https://github.com/ant-design/ant-design/blob/master/components/input/style/token.ts)                                                                                                                                                       |
| GOV.UK Frontend | 19px                  | 19px    | Fixed 19px on input, select and textarea.                                                                                                            | [input/_mixin.scss](https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/input/_mixin.scss)                                                                                                                           |
| Carbon          | 14px                  | 14px    | Nothing. The issue was closed as stale.                                                                                                              | [#2019](https://github.com/carbon-design-system/carbon/issues/2019)                                                                                                                                                                                                |
| Spectrum        | larger touch scale    | 14px    | Scales the whole UI when the pointer isn't fine (v3 `any-pointer: fine`, S2 `--s2-scale`).                                                           | [mediaQueries.ts](https://github.com/adobe/react-spectrum/blob/main/packages/@adobe/react-spectrum/src/provider/mediaQueries.ts)                                                                                                                                   |
| Primer          | 16px on iOS           | 14px    | `@supports (-webkit-touch-callout: none)` below 768px on `.form-control` and `.form-select`. Primer React only does this for the SelectPanel filter. | [form-control.scss](https://github.com/primer/css/blob/main/src/forms/form-control.scss), [#6139](https://github.com/primer/react/pull/6139)                                                                                                                       |

## Why switch on pointer type, not width

- **Width breakpoints miss landscape.** iPhones in landscape are 667–932px wide. A switch at `sm` (640px) or `md` (768px, which shadcn and Primer use) still zooms in landscape on every current iPhone except the SE.
- **Pointer type covers both orientations.** `pointer: coarse` matches on every iPhone in portrait and landscape. Desktop stays at 14px, which was a "done when" requirement. This follows Spectrum's approach.
- **Side effects are harmless.** Touch tablets and Android phones also get 16px, which reads better on touch anyway. A touch laptop whose primary pointer is fine stays at 14px.
- **No shared changes.** It's a built-in Tailwind v4 variant, so no token or config change was needed.

**Rejected:**

- `maximum-scale=1` (fails WCAG 1.4.4 on Android).
- 16px with `transform: scale(0.875)` (distorts layout and hit areas, and blurs text).
- Primer's iOS-only `@supports` test (relies on a WebKit-only feature, and iPad gets 16px too).
- Width breakpoints (miss landscape).

## For consumers

A `className` text size (for example `text-xs`) changes a control's size with a mouse or trackpad only. tailwind-merge doesn't treat `pointer-coarse:text-base` as a conflict, so touch stays at 16px, and that's what stops the zoom. To change the touch size as well, pass a `pointer-coarse:` size, for example `pointer-coarse:text-lg`. Below 16px, iPhone zooms again.

## What changed and how it was checked

**Changed:** Input (all variants, through the input group), Textarea, NumberField, the Combobox and Autocomplete input (it inherits the control's size), OTPField at `sm`, and the Select trigger (its Value inherits the size since GEO-990). Sizes `sm` and `md` get `pointer-coarse:text-base`. `lg`, and OTPField's `md` and `lg`, were already 16px or more.

**Measured in Chromium with Playwright** (`hasTouch` + `isMobile`, so `pointer: coarse` matches). The run covered 81 stories across those seven components and about 1,235 text fields and Select triggers and values in each setup:

| Setup          | Before                            | After                                 |
| -------------- | --------------------------------- | ------------------------------------- |
| Touch 375×812  | 68 stories had a field under 16px | 0 (sizes 16, 18, 20)                  |
| Touch 932×430  | 69 stories                        | 0                                     |
| Mouse 1280×800 | 14, 16, 18, 20                    | identical per story (count and sizes) |

The full-screen Combobox sheet input measures 16px on touch.

**Not covered:** a real iPhone. Chromium's touch emulation checks the media query and the computed size, which are exactly what WebKit's rule reads.

**Sign-off /improve:** one finding, documentation. The consumer override behaviour above wasn't written down; it now is. Checked and unchanged: every field inherits from an element with the class (Phone's code picker inherits the input group's size; the Combobox chips input inherits the control's), and `lg` is untouched.
