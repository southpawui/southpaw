# CopyButton — Research (GEO-978)

CopyButton copies text to the clipboard and says so. By default it's an icon button whose Tooltip is its name ("Copy email"). After a copy it swaps to a check, the tooltip says "Copied" for 2s, and screen readers hear "Copied" through `lib/announce`.

It starts from DescriptionList's internal `copy-button.tsx` and the shared `lib/use-copy-to-clipboard.ts` (GEO-966). DescriptionList then adopts the public component.

Researched on 2026-11-28 across all 9 libraries, from their docs and their source.

## Who has what

Only Mantine, Chakra and Carbon ship a public copy button. Ant has one built into Typography (`copyable`), and Primer has one only in its Rails ViewComponents. shadcn, MUI, GOV.UK and Spectrum each have an internal one on their own docs site; the columns marked * describe that.

| Feature                       | shadcn* | Mantine               | Chakra               | MUI*      | Ant                    | GOV.UK*                 | Carbon                  | Spectrum*    | Primer                       |
| ----------------------------- | ------- | --------------------- | -------------------- | --------- | ---------------------- | ----------------------- | ----------------------- | ------------ | ---------------------------- |
| Public component              | –       | ✅ CopyButton         | ✅ Clipboard         | –         | Typography `copyable`  | –                       | ✅ CopyButton           | –            | ViewComponents only          |
| Icon-only by default          | ✅      | BYO                   | composition          | –         | ✅                     | –                       | ✅                      | ✅           | ✅                           |
| Visible text variant          | –       | BYO                   | ✅                   | ✅        | –                      | ✅ "Copy code"          | ✅                      | –            | ✅                           |
| Tooltip is the label          | –       | docs example          | –                    | –         | ✅                     | –                       | ✅                      | static       | ✅                           |
| "Copied" feedback             | –       | BYO                   | aria-label           | text only | tooltip + aria         | text                    | tooltip + aria          | –            | tooltip                      |
| Icon swaps to a check         | ✅      | BYO                   | ✅                   | –         | ✅                     | –                       | –                       | ✅           | ✅ success colour            |
| Reset after (ms)              | 2000    | 1000 / hook 2000      | 3000                 | 1200      | 3000                   | 5000                    | 2000                    | 2000         | 2000                         |
| Configurable reset            | –       | ✅                    | ✅                   | –         | –                      | –                       | ✅                      | –            | –                            |
| Live-region announcement      | –       | –                     | –                    | –         | –                      | ✅ assertive            | –                       | –            | ✅ polite, repeats announced |
| Failure state                 | silent  | `error`               | none (false success) | silent    | likely false success   | resets                  | none (always "Copied!") | toast        | guidance                     |
| Success only after the write  | ✅      | ✅                    | –                    | ✅        | ✅                     | ✅                      | –                       | ✅           | ✅                           |
| execCommand fallback          | ✅      | –                     | ✅                   | via lib   | ✅                     | ClipboardJS             | via lib                 | –            | ✅                           |
| onCopy callback               | –       | –                     | `onStatusChange`     | –         | ✅                     | –                       | onClick                 | –            | event                        |
| Copy from an element / input  | –       | –                     | ✅ Input, ValueText  | –         | children text          | `<pre>`                 | innerText               | `getText`    | ✅ `for=id`                  |
| Lazy or async value + loading | –       | –                     | –                    | –         | ✅ Promise + spinner   | –                       | –                       | `getText`    | guidance                     |
| Render prop / asChild / hook  | –       | ✅ render prop + hook | ✅ asChild + hook    | –         | –                      | –                       | –                       | –            | –                            |
| Custom icons                  | –       | BYO                   | ✅                   | –         | ✅                     | –                       | children                | –            | slot                         |
| Sizes / variants              | Button  | BYO                   | Button               | –         | –                      | –                       | kind, md–lg             | S/M/L, quiet | Button                       |
| Disabled                      | Button  | BYO                   | –                    | –         | –                      | –                       | Button                  | –            | aria-disabled                |
| Translatable labels           | –       | BYO                   | ✅                   | –         | ✅ locale              | –                       | ✅                      | ✅           | –                            |
| Rich text / HTML              | –       | –                     | –                    | –         | ✅ `format: text/html` | –                       | –                       | –            | –                            |
| Copy next to an input         | –       | –                     | ✅ Clipboard.Input   | –         | –                      | ✅ publishing component | –                       | –            | ✅ guidance                  |

### Notes per library

- **shadcn** (`apps/v4/components/copy-button.tsx`, docs site only). Takes `value`; ghost Button; icon swaps copy → check; a fixed 2s reset, only after a successful copy. Clipboard API with an execCommand fallback. Its accessible name is a static sr-only "Copy". Nothing is announced and failures are silent.
- **Mantine** (`CopyButton`, `useClipboard`). Takes `value` and `timeout`, with a render-prop child `({ copied, copy })`. It renders nothing itself. The hook reports `error` and has no fallback. All feedback and a11y are left to you; the docs show a Tooltip that switches "Copy"/"Copied".
- **Chakra v3** (`Clipboard`, on Ark/Zag).
  - Parts: Root, Trigger, Indicator, Input, ValueText.
  - Root props: `value`, `timeout` (3000), `onStatusChange`, `translations` (the trigger's aria-label switches "Copy to clipboard"/"Copied to clipboard"), and `asChild`.
  - **Flaw:** it shows "copied" before the write settles, so a failed write still reports success.
- **MUI** (docs `CodeCopyButton`, no public component). Visible text swaps "Copy" → "Copied", with a "(or ⌘C)" hint. Its aria-label never changes, so "Copied" is hidden from assistive tech. Fixed 1200ms reset.
- **Ant** (Typography `copyable`).
  - Config: `text` (a string, or a function returning a string or Promise, with a spinner while it loads), `onCopy`, `icon: [idle, copied]`, `tooltips: [idle, copied]` (locale defaults "Copy"/"Copied"), and `format: 'text/html'`.
  - Feedback: the icon swaps to a check and the tooltip changes; resets after 3000ms. Copies HTML through `ClipboardItem`.
  - **Flaw:** errors don't seem to block "Copied".
- **GOV.UK.** No component in govuk-frontend.
  - The Design System site's "Copy code" button changes its text to "Code copied" and fills an assertive live region _beside_ the button. Resets after 5s; created by JavaScript only (progressive enhancement).
  - The publishing components pair a read-only input with a "Copy" button.
  - The general lesson: say it in words.
- **Carbon** (`CopyButton`, `Copy`).
  - Props: `feedback` ("Copied!"), `feedbackTimeout` (2000), `iconDescription` ("Copy to clipboard", used as the aria-label), plus Button `kind` and size.
  - The tooltip and aria-label both switch to the feedback text.
  - It doesn't copy anything itself: your `onClick` does. So it shows "Copied!" even when your copy fails, and there's no live region.
- **Spectrum** (docs-site `CopyButton`, no public component).
  - Takes `text` or `getText()`, `size` S/M/L and `isQuiet`; an ActionButton with a static "Copy" tooltip.
  - The icon becomes a check only after the write succeeds; resets after 2000ms.
  - A failure shows a negative toast. Nothing is announced.
- **Primer.** No React component; the pattern page lists `CopyToClipboardButton` as internal only. ViewComponents `ClipboardCopy`, on `@github/clipboard-copy-element`:
  - takes `value` or `for` (an element id: an input's value, a link's href, or a node's text) and normalises odd whitespace;
  - a sibling polite live region gets "Copied!", with a non-breaking space appended so repeats are announced;
  - the icon swaps to a success-coloured check for 2s.
  - **Pattern guidance:**
    - name the content ("Copy branch name");
    - show success only after the write;
    - announce it;
    - on failure, show a critical inline icon, announce it, and suggest selecting the text and pressing the copy shortcut;
    - put it as a trailing action inside a TextInput;
    - show a loading state while fetching the value;
    - remove the button rather than disabling it.

## What we already have (from GEO-966)

The internal button and hook already do the hard parts better than most libraries:

- **The tooltip is its name** (`Tooltip.Root type="label"`), with hidden context, so it reads "Copy email" [Primer, Ant, Carbon].
- **Honest success:** "Copied" appears only after the write resolves. A failure shows a danger "Copy failed" tooltip and a warning icon. Chakra, Carbon and Ant get this wrong.
- **Announced** through `lib/announce` with `force`, so a second copy is heard [Primer, GOV.UK].
- **2s hold, then reset.** Escape dismisses the held tooltip (WCAG 1.4.13).
- **Clipboard API with an execCommand fallback**, and a copy that finishes after unmount is ignored.
- **Translatable labels.**

## Gaps

1. **Public API:** it takes `getText` and a required `labels` object. There's no `value`, no `timeout`, no `onCopy`, and the colour and size are fixed.
2. **No visible-text variant** [Chakra, Carbon, GOV.UK, MUI, Primer].
3. **No async value with a loading state** [Ant, Primer guidance, Spectrum `getText`].
4. **No copying from an element** (`for`/ref, e.g. an input's value) [Primer, Chakra Input, Carbon innerText].
5. **No copy-beside-an-input pattern** [Chakra, GOV.UK, Primer guidance]. Input already has `append`, so this is composition.
6. **No headless hook or render prop** [Mantine, Chakra]. The hook exists but isn't public.
7. **No custom icons** [Ant, Chakra].
8. **No HTML or rich-text copy** [Ant].
9. **No sizes or variants** [Spectrum, Carbon, Button].
10. **The failure doesn't help the user recover**: no "Select the text and press Ctrl+C" [Primer].
11. **Disabled isn't defined** [Primer: remove instead; Carbon/Button: disabled].

## Decisions

1. **Anatomy and server safety.** (a) One component, `CopyButton`, in a `"use client"` file. It's a single export, not a namespace, so it needs no parts split; `CopyButton.tsx` with the directive passes the GEO-972 guard. (b) A compound `CopyButton.Root`/`Trigger`/`Indicator` [Chakra], which would need the parts split.
2. **What to copy.**
   - (a) **Recommended.** `value` (a string), or `getValue` (a function returning a string or a Promise) for values that are lazy or fetched; a Promise shows a loading state [Ant, Spectrum, Primer]. Plus `target` (a ref or an element id) to copy an input's value or an element's text [Primer `for`, Chakra Input].
   - (b) `value` only [Mantine, Carbon].
3. **Default look.** (a) Icon-only: a ghost Button sized `icon`, with the Tooltip as its name (`Tooltip type="label"`) [Primer, Carbon, Ant, shadcn, Spectrum]. (b) Visible text by default.
4. **Visible-text variant.**
   - (a) **Recommended.** `label` shows the text in the button ("Copy" → "Copied"). Then there's no tooltip, because the text is the name. The icon still swaps, and the announcement still happens [Chakra, Carbon, GOV.UK, MUI].
   - (b) None.
5. **Naming the content.** (a) `context` adds hidden text to the name ("Copy" + " email" reads "Copy email"), with a dev warning when an icon-only CopyButton has no `context` and no `aria-label` [Primer guidance]. (b) No warning.
6. **Feedback.** (a) Keep George's decision from GEO-966: the icon swaps to a check, the tooltip says "Copied", held for `timeout` (default 2000ms), and it's announced through `lib/announce` (forced). No toast. (b) Also offer a toast (Spectrum, for failures).
7. **Check colour.** House rule: accent, not brand.
   - (a) **Recommended.** The check and "Copied" use the success tone, as the internal button does today and as Primer does. Success is a meaning, not a brand colour, and accent stays for the idle control.
   - (b) Use accent for the check too.
8. **Failure.**
   - (a) **Recommended.** Keep the danger "Copy failed" tooltip and warning icon, and add a hint in the tooltip and the announcement: "Select the text and press Ctrl+C" (or ⌘C on Mac, from Kbd's `usePlatform`). The hint is translatable [Primer guidance].
   - (b) Keep "Copy failed" without the hint.
9. **Timing and callback.** (a) `timeout` (default 2000) and `onCopy(text, ok)` [Mantine, Chakra, Carbon, Ant]. (b) Fixed.
10. **Headless use.** (a) Export `useCopyToClipboard` publicly from the CopyButton entry, as the documented way to build your own UI, plus the `render` prop through Button [Mantine, Chakra]. (b) Keep the hook internal.
11. **Icons.** (a) An `icons` prop for `{ copy, copied, failed }`, defaulting to Phosphor Copy, Check and WarningCircle [Ant, Chakra]. (b) Fixed icons.
12. **Size and variant.** (a) Pass Button's `size` (sm, md, lg; icon-only stays square) and `variant` (ghost by default, outline). Accent focus and hover come from Button; never brand. Disabled uses Button's disabled with no hover (house rule), and the docs say to remove the button rather than disable it when there's nothing to copy [Primer]. (b) Fixed size.
13. **HTML copy.**
    - (a) **Recommended.** `format="text/html"` with `value` as HTML: writes a `ClipboardItem` with both `text/html` and a plain-text fallback, and falls back to plain text where `ClipboardItem` is missing [Ant].
    - (b) Plain text only.
14. **Copying beside an input.** (a) No new part. A story and docs show `<Input readOnly value={…} append={<CopyButton target={inputRef} context="API key" />} />`, and a story selects the input's text on focus [Chakra, GOV.UK, Primer]. (b) A dedicated `CopyButton.Input`.
15. **Labels.** (a) A `labels` prop for `copy`, `copied`, `copyFailed` and `failedHint`, with English defaults, so it's optional, unlike the internal one [Ant, Chakra, Carbon]. (b) Required labels.
16. **DescriptionList.** (a) `Details copyable` switches to the public CopyButton, and `copy-button.tsx` is deleted. DescriptionList's behaviour and look are unchanged, and its tests must still pass. (b) Leave DescriptionList on the internal button.

## Recommended not to build

- **Chakra's ValueText and Indicator parts:** the visible-text variant (4) and `icons` (11) cover them without a compound API.
- **A toast** [Spectrum]: George chose the tooltip for GEO-966. A toast is too heavy for an inline copy.
- **An assertive live region** [GOV.UK]: polite through `lib/announce` is enough, and "assertive" interrupts.
- **The "(or ⌘C)" shortcut hint on success** [MUI]: noise. The shortcut appears only on failure (8).
- **Whitespace normalisation** [Primer]: copy exactly what was given. The caller decides.

## Stories and tests planned

**Stories** (`sm:max-w-md`):

- Default: icon-only with `context`.
- States: idle, copied (held), failed (with the hint), loading (async value), disabled, and focus (static preview).
- Text variant.
- Sizes and variants.
- Copy from an input (Input `append` and `target`).
- Async value.
- HTML copy.
- Custom icons.
- Headless (the hook with your own Button).
- DescriptionList, showing that it adopted the component.
- Density.
- Themes: every state, size and variant in light, dark and high contrast.
- RTL.

**Tests:**

- Copies `value`, `getValue` (sync and async, with loading) and `target` (an input's value, an element's text).
- Success only after the write; failure shows the hint; announcements are forced.
- `timeout` and `onCopy`.
- The tooltip is the name, with `context`; the text variant has no tooltip.
- Escape dismisses the held tooltip.
- HTML writes a `ClipboardItem`, with a plain-text fallback.
- `icons`, `labels`, `size`, `variant` and disabled.
- Ref and `render`.
- SSR.
- The guard: the file has `"use client"`.
- DescriptionList's copy tests still pass.
