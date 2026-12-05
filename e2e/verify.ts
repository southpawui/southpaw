/**
 * Component verification tool — runs ALL checks in sequence.
 * This is the single source of truth for whether a component is ready.
 *
 * Usage:
 *   pnpm verify <component-name>
 *
 * Example:
 *   pnpm verify radio
 *   pnpm verify checkbox
 *
 * Runs:
 *   1. Unit tests (Vitest)
 *   2. Per-story checks (single navigation per story):
 *      - A11y audit (axe-core, violations + inconclusives)
 *      - Duplicate ID check
 *      - Accessible name check (all interactive elements)
 *      - Label check: every <label for> points at a labelable element (GEO-994; axe has no rule)
 *      - DOM redundancy check (redundant wrapper divs)
 *   3. Screenshots of all stories (saved for user review)
 */

import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { execSync } from "child_process";

const STORYBOOK_URL =
  process.env.STORYBOOK_URL ?? `http://localhost:${process.env.STORYBOOK_PORT ?? "6006"}`;

const component = process.argv[2];
if (!component) {
  console.error("Usage: pnpm verify <component-name>");
  console.error("Example: pnpm verify radio");
  process.exit(1);
}

const prefix = `components-${component.toLowerCase()}`;
let failures = 0;

function fail(msg: string) {
  console.error(`  ❌ ${msg}`);
  failures++;
}

function pass(msg: string) {
  console.log(`  ✅ ${msg}`);
}

// Page-level rules to ignore (Storybook iframe issues, not component issues)
const IGNORE_RULES = ["landmark-one-main", "page-has-heading-one", "region", "bypass"];

/*
 * Base UI focus guards: `span[data-base-ui-focus-guard]` are the focus-trap
 * sentinels Base UI renders around an open popup (aria-hidden, tabindex=0).
 * axe flags them under `aria-hidden-focus` when a story renders a popup that
 * is already open and non-modal (e.g. Menu showcase stories). A menu opened by
 * the user passes. Only these nodes, and only for this rule, are dropped; any
 * other aria-hidden-focus node, and every other rule, still fails as before.
 *
 * Base UI inert outside: while a Combobox/Autocomplete popup is open with its
 * input outside the popup, Base UI's focus manager is always modal
 * (`focusManagerModal = !inputInsidePopup || modal`, not configurable) and
 * marks everything else `aria-hidden` + `data-base-ui-inert`. Showcase stories
 * that render a popup already open next to other fields therefore trip this
 * rule. In use it's harmless: Tab from the open input closes the popup and the
 * hiding is removed before focus moves on (checked in Chromium, GEO-934).
 * Same scope as the focus guards: only `data-base-ui-inert` nodes, only for
 * `aria-hidden-focus`.
 */
type AxeRuleResult = { id: string; nodes: { html: string }[] };
const BASE_UI_HIDDEN_MARKERS = ["data-base-ui-focus-guard", "data-base-ui-inert"];
function dropFocusGuards<T extends AxeRuleResult>(results: T[]): T[] {
  return results
    .map((r) =>
      r.id === "aria-hidden-focus"
        ? {
            ...r,
            nodes: r.nodes.filter(
              (n) => !BASE_UI_HIDDEN_MARKERS.some((marker) => n.html.includes(marker)),
            ),
          }
        : r,
    )
    .filter((r) => r.id !== "aria-hidden-focus" || r.nodes.length > 0);
}

type Page = Awaited<ReturnType<Awaited<ReturnType<typeof chromium.launch>>["newPage"]>>;

const errorMessage = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).split("\n")[0];

// Wait for the story to render instead of a fixed delay. A cold Storybook (CI) can still be
// compiling, or Vite can reload the page after optimising a newly found dependency.
async function openStory(page: Page, story: string) {
  await page.goto(`${STORYBOOK_URL}/iframe.html?id=${story}&viewMode=story`);
  await page.waitForSelector("#storybook-root > *", { timeout: 30000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(500);
}

// Retry once: an audit can throw if Vite reloads the page mid-run ("Execution context was
// destroyed"). A real violation is a result, not an exception, so a retry can't hide one.
async function auditStory(page: Page, story: string) {
  const run = () =>
    new AxeBuilder({ page })
      .include("#storybook-root")
      .exclude("p[style*='color: red']") // Storybook error messages
      .analyze();
  try {
    return await run();
  } catch (error) {
    console.log(
      `  ↻  ${story} — audit threw (${errorMessage(error)}); reloading and retrying once`,
    );
    await openStory(page, story);
    return await run();
  }
}

async function main() {
  console.log(`\n🔍 Verifying component: ${component}\n`);

  // Step 1: Unit tests
  console.log("━━━ Step 1: Unit Tests ━━━");
  try {
    execSync("pnpm test", { cwd: process.cwd(), stdio: "pipe" });
    pass("All unit tests pass");
  } catch {
    fail("Unit tests failed — run `pnpm test` to see errors");
  }

  // Step 2: Fetch stories
  console.log("\n━━━ Step 2: Fetching stories ━━━");
  let stories: string[] = [];
  try {
    const res = await fetch(`${STORYBOOK_URL}/index.json`);
    const index = (await res.json()) as { entries: Record<string, { id: string }> };
    stories = Object.values(index.entries)
      .map((e) => e.id)
      .filter((id) => id.startsWith(prefix + "--") || id === prefix);
  } catch {
    fail(`Could not fetch stories from ${STORYBOOK_URL}. Is Storybook running?`);
    process.exit(1);
  }

  if (stories.length === 0) {
    fail(`No stories found matching "${prefix}"`);
    process.exit(1);
  }
  pass(`Found ${stories.length} stories`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Step 3: Per-story checks (single navigation per story)
  console.log("\n━━━ Step 3: Per-story checks ━━━");
  for (const story of stories) {
    await openStory(page, story);

    // 3a: A11y audit (violations + inconclusives)
    try {
      const results = await auditStory(page, story);
      const violations = dropFocusGuards(
        results.violations.filter((v) => !IGNORE_RULES.includes(v.id)),
      );
      const incomplete = dropFocusGuards(
        results.incomplete.filter((v) => !IGNORE_RULES.includes(v.id)),
      );

      if (violations.length > 0) {
        violations.forEach((v) => fail(`${story} — [${v.impact}] ${v.id}: ${v.description}`));
      } else if (incomplete.length > 0) {
        incomplete.forEach((v) =>
          console.log(
            `  ⚠️  ${story} — [inconclusive] ${v.id}: ${v.nodes.length} node(s) need manual review`,
          ),
        );
        pass(`${story} — a11y pass (${incomplete.length} inconclusive — manual review needed)`);
      } else {
        pass(`${story} — a11y pass (${results.passes.length} passes)`);
      }
    } catch (error) {
      fail(`${story} — a11y audit error: ${errorMessage(error)}`);
    }

    // 3b: Duplicate ID check
    const dupes = await page.evaluate(() => {
      const idMap = new Map<string, string[]>();
      document.querySelectorAll("[id]").forEach((el) => {
        const id = el.id;
        if (!idMap.has(id)) idMap.set(id, []);
        idMap
          .get(id)!
          .push(
            el.tagName + (el.getAttribute("data-slot") ? `[${el.getAttribute("data-slot")}]` : ""),
          );
      });
      const dups: Record<string, string[]> = {};
      idMap.forEach((els, id) => {
        if (els.length > 1) dups[id] = els;
      });
      return dups;
    });

    if (Object.keys(dupes).length > 0) {
      fail(`${story} — duplicate IDs: ${JSON.stringify(dupes)}`);
    } else {
      pass(`${story} — no duplicate IDs`);
    }

    // 3c: Accessible name check
    const missing = await page.evaluate(() => {
      const interactiveRoles = ["checkbox", "radio", "switch", "button", "combobox", "slider"];
      const elements = document.querySelectorAll(
        interactiveRoles.map((r) => `[role="${r}"]`).join(","),
      );
      const issues: string[] = [];
      elements.forEach((el) => {
        const role = el.getAttribute("role");
        const ariaLabel = el.getAttribute("aria-label");
        const ariaLabelledby = el.getAttribute("aria-labelledby");
        const textContent = el.textContent?.trim();
        const title = el.getAttribute("title");

        if (!ariaLabel && !ariaLabelledby && !textContent && !title) {
          const slot = el.getAttribute("data-slot") || el.tagName.toLowerCase();
          issues.push(`${role} (${slot}) has no accessible name`);
        }

        if (ariaLabelledby) {
          // A list of ids (GEO-994: "<field label> <itself>"), so check each one
          for (const id of ariaLabelledby.split(/\s+/).filter(Boolean)) {
            if (!document.getElementById(id)) {
              issues.push(
                `${role} aria-labelledby="${ariaLabelledby}" references missing id "${id}"`,
              );
            }
          }
        }
      });
      return issues;
    });

    if (missing.length > 0) {
      missing.forEach((m) => fail(`${story} — ${m}`));
    } else {
      pass(`${story} — all interactive elements have accessible names`);
    }

    // 3c2: Label check (GEO-994). A <label for> must point at a labelable element (HTML spec;
    // Chrome DevTools and the Nu checker report it, axe doesn't). Group controls use a
    // non-<label> named through aria-labelledby instead.
    const badLabels = await page.evaluate(() => {
      const labelable =
        "button, input:not([type=hidden]), meter, output, progress, select, textarea";
      const issues: string[] = [];
      document.querySelectorAll("label[for]").forEach((label) => {
        const id = label.getAttribute("for")!;
        const target = document.getElementById(id);
        const text = (label.textContent ?? "").trim().slice(0, 40);
        if (!target) issues.push(`label "${text}" has for="${id}", but no element has that id`);
        else if (!target.matches(labelable)) {
          issues.push(
            `label "${text}" points at a <${target.tagName.toLowerCase()}>, which isn't labelable`,
          );
        }
      });
      return issues;
    });

    if (badLabels.length > 0) {
      badLabels.forEach((m) => fail(`${story} — ${m}`));
    } else {
      pass(`${story} — every label for points at a labelable element`);
    }

    // 3d: DOM redundancy check
    const warnings = await page.evaluate(() => {
      function findRedundant(el: Element, path: string): string[] {
        const w: string[] = [];
        const children = Array.from(el.children);
        if (el.tagName === "DIV" && children.length === 1 && children[0].tagName === "DIV") {
          const parentSlot = el.getAttribute("data-slot");
          const childSlot = children[0].getAttribute("data-slot");
          const parentRole = el.getAttribute("role");
          const childRole = children[0].getAttribute("role");
          if (!parentSlot && !childSlot && !parentRole && !childRole) {
            w.push(`${path}: <div> wraps single <div> with no semantic purpose`);
          }
        }
        children.forEach((child) => {
          w.push(
            ...findRedundant(
              child,
              `${path}>${child.tagName.toLowerCase()}${child.getAttribute("data-slot") ? `[${child.getAttribute("data-slot")}]` : ""}`,
            ),
          );
        });
        return w;
      }
      const root = document.querySelector("#storybook-root > *");
      return root ? findRedundant(root, "root") : [];
    });

    if (warnings.length > 0) {
      warnings.forEach((w) => fail(`${story} — ${w}`));
    } else {
      pass(`${story} — no redundant wrappers`);
    }
  }

  // Step 4: Screenshots
  console.log("\n━━━ Step 4: Screenshots ━━━");
  for (const story of stories) {
    try {
      execSync(`pnpm screenshot ${story} --update`, { cwd: process.cwd(), stdio: "pipe" });
      pass(`${story} — screenshot saved`);
    } catch {
      fail(`${story} — screenshot failed`);
    }
  }

  await browser.close();

  // Summary
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  if (failures > 0) {
    console.error(`\n❌ FAILED — ${failures} issue(s) found. Fix before committing.\n`);
    process.exit(1);
  } else {
    console.log(`\n✅ ALL CHECKS PASSED — ${component} is ready for review.\n`);
    console.log(
      `Screenshots saved in e2e/__screenshots__/ — ask user to review before committing.\n`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
