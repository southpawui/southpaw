# @southpawui/ui — Package Change Log

Changes that apply across the package, not to one component. Each component's own `LOG.md` records its own changes.

## 2026-11-29 — Function className kept everywhere it was dropped (GEO-958)

- **Already in place:** `lib/merge-class-name` (`mergeClassName`, `resolveClassName`) and its family tests.
- **Audit:** `cn()` accepts a function without a type error, because clsx's `ClassValue` includes `Record<string, any>`. With `cn` temporarily typed to reject function arguments, `tsc` listed 4 sites. A grep found the `className as string` casts that hide the rest. A JSX scan for `className` set before an undestructured spread found nothing new.
- **Fixed:** 17 parts in 6 components: Fieldset.Root, Switch.Thumb, Menu's 5 items, NavigationMenu's List, Item, Trigger, Content and Link (desktop and stacked), 5 Combobox/Autocomplete slots, and CopyButton. Plus Tooltip.Trigger's `render` element. There are no `className as string` casts left.
- **New in lib:**
  - `mapClassNameState`: re-targets a className written for one part's state onto a part with another state (NavigationMenu's drawer).
  - `keepRenderClassName`: keeps a `render` element's function className instead of letting Base UI stringify it.
- **Test helper:** `src/test-utils/function-class-name.ts` (`functionClassName`, `expectFunctionClassName`). A recording className function, and an assertion that it was called with the expected state and that its class sits next to the base class.
- **After rebasing onto GEO-954 (a083d54):**
  - Input.Phone and Input.Card replaced their width with any consumer className. Fixed; see Input/LOG.md.
  - Field (Error included), Form.Root, ButtonGroup and lib/control-size: checked, no change needed. They already use `mergeClassName`, or have no className.
- **Every styled trigger (George: "a"):** `keepRenderClassName` is now on 10 more parts, which an exhaustive render sweep of every trigger and close part found to be affected. They're Accordion, Collapsible, ContextMenu, Menu (also covering Menubar), Menu's submenu, NavigationMenu, PreviewCard and Select triggers, and the Dialog and Drawer CloseButtons. There's one parametrised test per part, each failing on the previous code.
- **Combobox full screen (George: "a"):** `controlProps` reach the field button, and a function className gets the inline control's state shape, through `mapClassNameState`. The mapping is in Combobox/LOG.md.
- **Test helper:** `base` is now optional in `expectFunctionClassName`, because a part's own layout classes can override a Button's through tailwind-merge, as intended.
- **Sign-off /improve** (1 finding, fixed): `keepRenderClassName` put the part's classes _before_ the element's function result. Base UI joins a string render-element className as "element, then part", so in a conflict the part wins. With a function the element won instead, so the same classes styled differently depending on their form. The order now matches Base UI. Test: string and function forms give identical classes with a conflicting `px-*`; it fails on the previous order. Checked and unchanged: the mergeProps and ref handling (as Base UI's own render merge), the Combobox controlProps spread (the button's own props win), the NavigationMenu and Combobox state mappings (typed), and no `cn()` call or cast bypasses the guard.
- **`cn` type guard** (George: "guard a"): `lib/cn.ts` now rejects a function argument at the type level, through a mapped tuple type. Runtime is unchanged. With it on, `tsc` finds no remaining site, and there are no `className as string` casts left. `lib/cn.test.ts` holds a `@ts-expect-error` check, so removing the guard fails typecheck.

## 2026-11-28 — Form reset for controls that keep state (GEO-979)

- **`lib/use-form-reset.tsx`** (`useFormResetKey`, `FormResetOwner`): Base UI 1.9 keeps a control's value in React state, and a native form reset (`form.reset()`, `<button type="reset">`, or React 19's reset after a successful `action`) doesn't touch it (mui/base-ui#6206, #1346).
  - The hook listens for the form's `reset` event, waits until the browser has reset the inputs, and ignores a cancelled reset. It then bumps a `key` that remounts the Base UI root, and `onReset` resets any state of our own in the same render.
  - Focus goes back to the same element in the new tree, or the nearest one left if it's gone.
  - `FormResetOwner` lets a group (CheckboxGroup, ToggleGroup) reset its items itself.
  - `form` ties a control to a form it isn't inside, as Base UI's `form` prop does.
  - It's used by Checkbox, CheckboxGroup, Switch, RadioGroup, NumberField, Slider, and Toggle and ToggleGroup (only with a `name`). Each component's LOG.md has the details.
- **`lib/merge-refs.ts`:** Tooltip's private `mergeRefs`, now shared. Pure, so server-safe, and listed with the pure helpers in `use-client.test.ts`.
- **Sign-off /improve** (3 findings, all fixed):
  1. `mergeRefs` dropped React 19 ref cleanups. A callback ref that returned a cleanup never had it run, and it was called with null instead. The merged ref now returns a cleanup that runs each ref's own cleanup, or calls it with null when it has none. Test: `lib/merge-refs.test.tsx`, which fails on the previous version.
  2. A control tied to a form through Base UI's `form` prop, from outside that form, didn't reset, because the hook only looked at `closest("form")`. It now takes `form`, passed by Checkbox, Switch, RadioGroup, NumberField and Slider. (Toggle and ToggleGroup render their own hidden inputs and have no `form` prop.) Tests: the hook test and a Checkbox one, both failing without it.
  3. There was no direct test of the hook. `lib/use-form-reset.test.tsx` now covers timing and `onReset`, a cancelled reset, another form's reset, no form, `enabled: false`, `form`, `FormResetOwner`, focus restored, focus left alone and the focus fallback.
  - **Checked, not changed:**
    - A remount gives a control new auto ids (`useId`). In Chromium after a reset, every `aria-labelledby` and `aria-describedby` still resolves, clicking a label still toggles its control, there are no duplicate ids, and axe reports no violations.
    - The 2 group `label[for]`s that point at nothing (Plan, Alignment) are the same before and after a reset. They come from Field.Label on group controls and predate this change. Flagged.
    - Field errors that survive a reset behave the same as a native Input's. That's a Form-level question, out of scope.

## 2026-11-28 — Typecheck covers every TypeScript workspace (GEO-951)

**Already in place** (from `a2f5f84`, GEO-970 Part A):

- `packages/ui` has `"typecheck": "tsc --noEmit"`, and its tsconfig `include: ["src"]` covers components, stories, tests and lib, with vitest and jest-dom types.
- The root `typecheck` runs `turbo typecheck`, and CI's Typecheck job runs `pnpm turbo typecheck`.

**What was still skipped:** `apps/storybook` had a tsconfig but no `typecheck` script, so Turbo never checked `.storybook/main.ts`, `preview.ts` or `vitest.setup.ts`. Checking it surfaced 5 real errors:

- `@storybook/react` and `vitest` didn't resolve from `apps/storybook`. Its config imports them, but it didn't declare them. Storybook 10's `@storybook/react-vite` doesn't re-export them.
- Two decorator parameters were implicitly `any` (a knock-on of the missing types).

The same tsconfig also re-included `packages/ui/src` without ui's test types, which produced hundreds of false jest-dom matcher errors.

**Fix (minimal):**

- `apps/storybook`: `"typecheck": "tsc --noEmit"`.
- devDependencies `@storybook/react` ^10 and `vitest` ^4.1.12. Both were already installed through other packages, at the same versions; the lockfile only adds the specifiers.
- The tsconfig `include` is narrowed to `.storybook/**/*.ts`. `packages/ui` checks its own source.

**Result:** `pnpm typecheck` runs 3 tasks (storybook, ui, docs), all passing.

**Proof:** with `size="huge"` in a Button story, `pnpm typecheck` exits 2: `Button.stories.tsx(53,47): error TS2322: Type '"huge"' is not assignable to type '"sm" | "md" | "lg" | "icon" | undefined'`, and `Failed: @southpawui/ui#typecheck`. Reverted, it exits 0 with 3 of 3 tasks.

**Not done (listed for the coordinator):** the root `e2e/*.ts` tools (verify, screenshot, a11y, dom, interact) aren't in any workspace and have no tsconfig. Checking them needs a root tsconfig plus root `@types/node`, Playwright and axe types, with an unknown error count, so it isn't a minimal change. `packages/tokens` and `packages/registry` have no TypeScript.

## 2026-11-23 — Server Components support (GEO-972)

**The problem.** Rendering any Southpaw component from a Next.js App Router Server Component crashed. The docs site (GEO-894) found it.

- No module had `"use client"`, so Next treated components that use hooks, context or Base UI as server code. The build failed with `TypeError: (0 , g.createContext) is not a function`.
- Badge imported Phosphor's main entry, which uses React context and can't run on the server.

**The fix**

1. **`"use client"` on every client module, and only those.**
   - It's the first line of every component, part and lib file that uses hooks, context, Base UI or `useRender`: 55 files, now 39 `X.parts.tsx` and 16 others (including `lib/use-overflow.ts` from Toolbar, GEO-928).
   - These stay server-safe with no directive: Badge, Card, Spinner, DescriptionList's `format.ts`, and lib's `announce`, `cn`, `connected`, `delay`, `format-count`, `input/card-utils`, `input/phone-utils`, `link` and `merge-class-name`.
2. **Compound components use Base UI's pattern** (George, option (a)).
   - **Why:** a Server Component can't read a property off a client module, so `Tabs.Root` came through as `undefined`.
   - **How:** each of the 39 compound components now has its implementation in `X.parts.tsx` (`"use client"`, one named export per part, such as `TabsRoot`). `X.tsx` is a server-safe entry that rebuilds the namespace (`export const Tabs = { Root: TabsRoot, … }`), re-exports every type (`export type *`), and lists the other value exports (hooks, constants, helpers) by name.
   - **`Object.assign` components** (Input, Kbd, Menubar, Skeleton and SkipLink, which can be rendered themselves and have parts) get a small server-safe stand-in component that renders the root. React 19 passes `ref` as a prop, so refs still work from client components.
   - The namespace has an explicit `typeof` type, so declarations stay portable.
   - Public API and import paths are unchanged. The `XRoot`-style names live only in the parts files and aren't re-exported.
3. **Phosphor.** Badge, the only server-safe module that imports an icon, uses `XIcon` from `@phosphor-icons/react/ssr`. Client modules keep the main entry. `@phosphor-icons/react` moved from devDependencies to dependencies (same range, `^2.1.10`; George, option (a)), because consumers render the icons and need it installed. The lockfile change is that move, plus pnpm filling in esbuild 0.28.2's optional platform entries and a deprecation note for `tldts`. No installed version changed.
4. **The directive survives.**
   - `packages/ui` has no build step: `exports` point straight at `src/**/*.tsx`, so nothing strips the directive.
   - **Rule for the registry builder** (`packages/registry/build.mjs`, still a placeholder): copy each file's first line as it is, because the `"use client"` line has to stay first.
5. **Guards.**
   - **`lib/use-client.test.ts`** scans every source file. It fails when:
     - a module that uses hooks, context, Base UI or `useRender` doesn't start with `"use client"`;
     - a module without the directive imports Phosphor's main entry;
     - a namespace entry (`X.tsx` next to `X.parts.tsx`) has the directive or any client-only code;
     - a client `X.tsx` exports a namespace object.
   - It also checks that `cn`, `merge-class-name`, `format-count` and `delay` stay directive-free.
   - **`apps/docs/app/rsc-check/page.tsx`** is a Server Component that renders all 51 component entries, compound ones through dotted access, with serialisable props only. `next build` prerenders it, so a regression fails the docs build.

**Proof** (`next build` in apps/docs):

- **Before:** `Error: Failed to collect page data for /rsc-check … TypeError: (0 , g.createContext) is not a function`.
- **With only the directive:**
  - The single-export components build.
  - Compound ones fail: `Error occurred prerendering page "/rsc-check" … Element type is invalid … got: undefined`.
- **After:** `✓ Generating static pages (5/5)` and `○ /rsc-check 636 kB`, prerendered static. The HTML holds the markup of every component.

**Sign-off (2026-11-23).** Rebased onto Toolbar (GEO-928, `419fa86`). Toolbar was split the same way, keeping all of GEO-928's behaviour in `Toolbar.parts.tsx`, and `lib/use-overflow.ts` got `"use client"`. The /improve pass found two things, both fixed: the counts above were stale after the rebase, and `/rsc-check` is now `noindex`, since it's a build check rather than a docs page. The generated entries were also checked: every value export is re-exported, typecheck is clean across stories and tests, and the `Object.assign` stand-ins pass `ref` through.

**Writing a new component**

- **Hooks, context, Base UI or `useRender`:** put `"use client"` on the first line.
- **Compound (a namespace of parts):** put the parts in `X.parts.tsx` with `"use client"` and named exports, and build the namespace in a server-safe `X.tsx`. The guard enforces this.
- **Pure markup:** leave the directive off, and import icons from `@phosphor-icons/react/ssr`.
- **Server Components can't pass functions as props.** Event handlers, `render` functions and `onValueChange` need a client parent.
