# CopyButton — Change Log

## 2026-11-29 — A state-function className is kept (GEO-958)

Base UI types `className` as `string | (state) => string`. `cn()` drops a function without a word, because clsx ignores it and TypeScript accepts it (clsx's `ClassValue` includes `Record<string, any>`).

- **className** (Button's, which may be a function of Button's state) went through `cn()`. It now uses `mergeClassName`.
- That wasn't enough on its own. CopyButton always renders its Button through `Tooltip.Trigger render={button}`, and Base UI stringified the function there: see Tooltip/LOG.md. Both are fixed.
- **Test:** a function className is called with Button's state (`{ disabled: false }`), and its class and `text-fg-muted` (ghost) are both on the button. It fails on the previous code.

## 2026-11-28 — Sign-off (GEO-978)

George signed off CopyButton ("go with recommendations"), with cursor option (a), fixed in Button and Toggle as their own commits.

**/improve findings, both fixed with tests**

1. **A `getValue` that throws synchronously** escaped the click handler: nothing was shown or announced. It's now a failed copy.
2. **A `target` that doesn't match an element** (a typo, or a ref not attached yet) copied an empty string and said "Copied", a false success. It now fails, with a dev warning.

**Checks:** 24 tests. `pnpm verify` passes for copybutton, descriptionlist, button and toggle.

## 2026-11-28 — Review fixes (coordinator and George)

1. **Disabled and loading cursor.** Both showed a computed `cursor: pointer`. _Superseded:_ George chose to fix it in Button (option (a)). CopyButton's workaround (`pointer-events-auto` and its own cursor classes) is removed, and it now inherits Button's `not-allowed` / `progress` cursor and no-hover. The original diagnosis follows.
   - **Cause, library-wide:** Button gives every button `cursor-pointer` and gives disabled and loading buttons `pointer-events: none`. The computed cursor stays `pointer`, and in practice the pointer shows whatever is underneath, never `not-allowed`. This affects every disabled or loading Button, and is reported separately.
   - **Fix in CopyButton:** disabled and loading take pointer events back (`pointer-events-auto` and `disabled:pointer-events-auto`, because Button's `disabled:pointer-events-none` outranks a plain class). They show `not-allowed` or `progress`, and every hover is removed (`hover:bg-transparent`, no text hover). Clicks are still ignored: disabled is native, and Base UI swallows clicks while loading.
   - **Chromium:** disabled is `not-allowed`, loading is `progress`, both with `pointer-events: auto`, and the disabled background doesn't change on hover.
2. **The label variant kept its context while loading.** It was named just "Copy" while loading; it's now "Copy link".
3. **The label variant's failure hint is now visible** (decision 8a). That variant is always wrapped in a Tooltip that opens only after a failed copy and shows the hint in a danger tooltip; Escape dismisses it.
   - It's always wrapped so the button never remounts and loses focus when the copy fails.
   - Tooltip describes its trigger by the popup even while closed, so the popup renders text only while failed. An idle button has no description; a failed one is described by the hint.
4. **The spinner was off-axis (George).** This was a Button problem, fixed there as its own commit (`fix(button)`): dy −2 to −3px before, 0 after. See Button's LOG.
5. **Copied is settled feedback (George).** While copied:
   - no hover background or colour change, no press scale, and `cursor: default`;
   - a click, Enter or Space does nothing, so there's no re-copy, no timer reset and no re-announcement;
   - it isn't disabled: no `disabled` or `aria-disabled`. It stays focusable and named "Copied", the tooltip holds, and Escape still dismisses it.
   - After `timeout` it's fully interactive again. Failed keeps its hover and click, because retrying is the recovery path.
   - **Chromium:** a copied cell has a transparent background, colour `rgb(20,108,46)` and a `default` cursor, both before and after hover, in ghost and outline. A failed cell's hover background changes to `rgba(0,0,0,0.04)`.

**Tests:** 22. New: the label's name while loading; the label's failure hint, with no remount and focus kept; the cursor and no hover; copied is settled (no second write, no re-announcement, not disabled); failed keeps its click.

### Considered and rejected

- **A click while copied re-copies** (the first build). It re-copied the same text, reset the timer and announced again: interaction nobody needs, and noise for screen-reader users. Copied is now settled feedback until it resets (George, 2026-11-28).

## 2026-11-28 — Implementation (GEO-978)

George approved all 16 decisions in RESEARCH.md ("copybutton all a"), including 2a, 4a, 7a, 8a and 13a. The rejected list stands: Chakra's ValueText and Indicator parts, a toast, an assertive live region, MUI's "(or ⌘C)" hint on success, and whitespace normalisation.

**Starting point:** DescriptionList's internal `copy-button.tsx` and `lib/use-copy-to-clipboard.ts` (GEO-966), which already showed success only after the write, announced through `lib/announce`, had a failure state, Escape-dismiss and an execCommand fallback. The internal button is now deleted; DescriptionList uses this one.

**Decisions as built**

1. **One component**, `CopyButton`, in a `"use client"` file. It's a single export, so there's no parts split. The GEO-972 guard passes, and `/rsc-check` renders it from a Server Component.
2. **What to copy.** `getValue()` (sync, or a Promise that shows a loading state), else `value`, else `target`, which is a ref or element id. From an input or textarea it copies the value, from anything else its text. A rejected `getValue` reports a failed copy through the hook's new `fail()`.
3. **Default look.** An icon-only ghost Button whose Tooltip is its name (`Tooltip type="label"`).
4. **`label`** shows "Copy" → "Copied" / "Copy failed" in the button, with no tooltip. The icon still swaps and the result is still announced.
5. **`context`** adds hidden text to the name, so it reads "Copy API key". An icon-only button with no `context`, `aria-label` or `aria-labelledby` gets a dev warning, once per mount.
6. **Feedback** (George's GEO-966 choice). The icon swaps to a check, and "Copied" is held in the tooltip for `timeout`. Escape dismisses it (WCAG 1.4.13). It's announced through `lib/announce`, forced, so repeats are heard. No toast.
7. **The check and "Copied" use the success tone** (`text-success`); failure uses `text-danger`. The idle control is ghost or outline, with Button's accent focus ring. Never brand.
8. **Failure.** A danger tooltip and a warning icon. The tooltip and the announcement say one sentence: "Copy failed. Select the text and press ⌘C" (Ctrl+C off Apple, via Kbd's `usePlatform`). The hint is translatable (`labels.failedHint(shortcut)`).
9. **`timeout`** (default 2000) and `onCopy(text, ok)`.
10. **Headless use.** The entry re-exports `useCopyToClipboard` (now with `fail()` and per-call `format` and `announce`), `copyText`, `htmlToText` and the types. `render` goes through Button.
11. **`icons`** replaces copy, copied or failed.
12. **`size`** sm/md/lg (icon-only stays square at the control height) and **`variant`** ghost/outline. Disabled is Button's disabled: native, no hover, no copy. The docs say to remove the button when there's nothing to copy.
13. **`format="text/html"`** writes a `ClipboardItem` with HTML and its text (via `DOMParser`). Where `ClipboardItem` or `clipboard.write` is missing, or the rich write is refused, it falls back to plain text.
14. **Copy beside an input** is a composition: `Input append={<CopyButton target={ref} context="API key" size="sm" />}` (story: From an input).
15. **`labels`** is optional, with English defaults: `copy`, `copied`, `copyFailed` and `failedHint`.
16. **DescriptionList** `Details copyable` uses CopyButton (`size="sm"`, its own `data-slot`, translations passed through). Its 48 tests pass unchanged. See DescriptionList's LOG.

**Built along the way**

- `data-slot="copy-button"`, which a consumer can override (DescriptionList keeps `description-list-copy`), and `data-status` set to idle, loading, copied or failed.
- **Kbd's platform naming:** it's `"apple"` / `"windows"` / `"other"`, not `"mac"`. My first draft compared against `"mac"`, and typecheck caught it.
- **`onCopy` collision:** `onCopy` clashed with the DOM `onCopy` event prop that Button inherits. It's omitted from the inherited props, so ours is the callback.

**Story fixes found in the screenshots**

- **The failure tooltip** first put "Copy failed" and the hint side by side with no stop. The tooltip lays out inline, so a block span didn't break the line. It's now the same single sentence as the announcement.
- **Density:** the label button stretched to full width in a flex column. `self-start` fixes it in the story; Button behaves the same everywhere.
- **Static states:** CopyButton has no prop to force a status, so States, Themes and RightToLeft use a `play` step that presses each button. Loading never resolves, failed rejects, and copied uses a stubbed clipboard, scoped to those stories. A 10-minute `timeout` holds the result for the screenshot.
- **Screenshot note:** in Themes, the held tooltips only show for the first theme. The others are below the fold in a full-page capture, and Base UI hides a tooltip whose trigger is off-screen. The buttons themselves show every state.

**Base fix, outside this component:** the docs `/rsc-check` page still used `<Form>` after GEO-935 made Form compound, so docs typecheck failed on the base (`c63a991`). It now uses `<Form.Root>`.

**Tests:** 17 in `CopyButton.test.tsx`:

- the name and context;
- `value`, sync and async `getValue` with loading, a failed fetch, and `target` by ref and by id;
- the failure hint and its announcement;
- `timeout` and `onCopy`, and Escape;
- the label variant;
- HTML through ClipboardItem, and the plain-text fallback;
- icons, labels, size and variant, and disabled;
- the warning, ref and slot override;
- the public hook;
- SSR, and the `"use client"` directive.

**Stories:** Default, States, Label, Sizes and variants, From an input, Async value, Rich text (HTML), Custom icons and labels, Your own UI (hook), In a DescriptionList, RightToLeft, Density and Themes. States and Themes show every state (idle, copied, failed, loading, disabled) in both variants and all three sizes, plus the label variant.
