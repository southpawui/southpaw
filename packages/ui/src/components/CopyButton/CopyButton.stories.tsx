import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { ClipboardTextIcon, CheckCircleIcon } from "@phosphor-icons/react";
import { CopyButton, useCopyToClipboard, type CopyButtonProps } from "./CopyButton";
import { Button } from "../Button/Button";
import { Field } from "../Field/Field";
import { Input } from "../Input/Input";
import { DescriptionList } from "../DescriptionList/DescriptionList";
import { cn } from "../../lib/cn";

const meta: Meta<typeof CopyButton> = {
  title: "Components/CopyButton",
  component: CopyButton,
  parameters: {
    docs: {
      description: {
        component:
          "Copies text and says so. Icon-only by default, named by its Tooltip (`context` makes it “Copy API key”). After a copy the icon becomes a check and the tooltip says “Copied” for 2s; screen readers hear it too. A failure says “Copy failed” and how to copy by hand. `label` shows the text in the button instead.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof CopyButton>;

const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <p className={cn("text-fg-muted mb-2 text-xs font-semibold uppercase tracking-wide", className)}>
    {children}
  </p>
);

/* ------------------------------------------------------------
 * Static states for screenshots: no prop forces a status, so a
 * `play` step presses every [data-press] button on load. Loading
 * never resolves, failed rejects, copied uses a stubbed clipboard
 * (the real one needs a user gesture and permission in a test
 * browser). The long timeout holds the result.
 * ------------------------------------------------------------ */

function stubClipboard() {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async () => {}, write: async () => {} },
    configurable: true,
  });
}

const pressAll = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  stubClipboard();
  for (const el of canvasElement.querySelectorAll<HTMLButtonElement>("[data-press]")) el.click();
};

const HOLD = 10 * 60 * 1000;
const STATES = ["idle", "copied", "failed", "loading", "disabled"] as const;
type State = (typeof STATES)[number];

function stateProps(
  state: State,
): Omit<Partial<CopyButtonProps>, "ref"> & { "data-press"?: string } {
  switch (state) {
    case "copied":
      return { value: "sk_live_123", timeout: HOLD, "data-press": "" };
    case "failed":
      return {
        getValue: () => Promise.reject(new Error("offline")),
        timeout: HOLD,
        "data-press": "",
      };
    case "loading":
      return { getValue: () => new Promise<string>(() => {}), "data-press": "" };
    case "disabled":
      return { value: "sk_live_123", disabled: true };
    default:
      return { value: "sk_live_123" };
  }
}

/** Every state, in one variant: icon-only at each size, then the label variant. */
function StateMatrix({ variant }: { variant: "ghost" | "outline" }) {
  return (
    <table className="text-fg-default text-sm [&_td]:align-middle">
      <thead>
        <tr className="text-fg-muted text-xs">
          <th className="pe-4 text-start font-semibold">{variant}</th>
          {STATES.map((s) => (
            <th key={s} className="px-4 text-start font-semibold">
              {s}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(["sm", "md", "lg"] as const).map((size) => (
          <tr key={size}>
            <td className="text-fg-muted pe-4 text-xs">{size}</td>
            {STATES.map((s) => (
              <td key={s} className="px-4 pb-6 pt-10">
                <CopyButton {...stateProps(s)} context="API key" size={size} variant={variant} />
              </td>
            ))}
          </tr>
        ))}
        <tr>
          <td className="text-fg-muted pe-4 text-xs">label</td>
          {STATES.map((s) => (
            <td key={s} className="px-4 pt-4">
              <CopyButton {...stateProps(s)} context="link" label size="sm" variant={variant} />
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

/* ============================================================
 * DEFAULT
 * ============================================================ */

export const Default: Story = {
  render: () => (
    <div className="flex items-center gap-2 p-8">
      <code className="text-fg-default bg-surface-sunken rounded px-2 py-1 text-sm">
        sk_live_51NzQ…
      </code>
      <CopyButton value="sk_live_51NzQ8yGfE2" context="API key" />
    </div>
  ),
};

/* ============================================================
 * STATES
 * ============================================================ */

export const States: Story = {
  play: pressAll,
  render: () => (
    <div className="flex flex-col gap-8 p-8 pt-12">
      <StateMatrix variant="ghost" />
      <StateMatrix variant="outline" />
      <p className="text-fg-muted max-w-xl text-sm">
        Valid and error don’t apply: a copy button has no value of its own. A failed copy is its
        error state.
      </p>
    </div>
  ),
};

/* ============================================================
 * VARIANTS
 * ============================================================ */

export const WithLabel: Story = {
  name: "Label (visible text)",
  render: () => (
    <div className="flex flex-wrap items-center gap-3 p-8">
      <CopyButton value="https://southpaw.dev/r/button.json" label context="link" />
      <CopyButton
        value="https://southpaw.dev/r/button.json"
        label
        variant="outline"
        context="link"
      />
      <CopyButton value="npx southpawui add button" label size="sm" context="command" />
    </div>
  ),
};

export const SizesAndVariants: Story = {
  name: "Sizes and variants",
  render: () => (
    <div className="flex flex-col gap-4 p-8">
      {(["ghost", "outline"] as const).map((variant) => (
        <div key={variant} className="flex items-center gap-4">
          <span className="text-fg-muted w-16 text-xs">{variant}</span>
          {(["sm", "md", "lg"] as const).map((size) => (
            <CopyButton
              key={size}
              value="x"
              context={`${variant} ${size}`}
              size={size}
              variant={variant}
            />
          ))}
        </div>
      ))}
    </div>
  ),
};

/* ============================================================
 * WHAT TO COPY
 * ============================================================ */

export const FromAnInput: Story = {
  name: "From an input",
  render: function Render() {
    const ref = React.useRef<HTMLInputElement>(null);
    return (
      <div className="p-8 sm:max-w-md">
        <Field.Root>
          <Field.Label>API key</Field.Label>
          <Input
            ref={ref}
            readOnly
            defaultValue="sk_live_51NzQ8yGfE2"
            // Select it on focus, so it can also be copied by hand
            onFocus={(e) => e.currentTarget.select()}
            append={<CopyButton target={ref} context="API key" size="sm" className="-me-1" />}
          />
          <Field.Description>
            Keep it secret. Anyone with it can use your account.
          </Field.Description>
        </Field.Root>
      </div>
    );
  },
};

export const AsyncValue: Story = {
  name: "Async value (loading)",
  render: () => (
    <div className="flex items-center gap-3 p-8">
      <span className="text-fg-default text-sm">Share link</span>
      <CopyButton
        context="share link"
        label
        variant="outline"
        // A fetched value: the button shows a spinner until it arrives
        getValue={() =>
          new Promise<string>((resolve) =>
            setTimeout(() => resolve("https://southpaw.dev/s/8fQ2"), 1500),
          )
        }
      />
    </div>
  ),
};

export const HtmlCopy: Story = {
  name: "Rich text (HTML)",
  render: () => {
    const html = "<p><strong>Southpaw</strong>: GOV.UK-level rigour with shadcn’s ergonomics.</p>";
    return (
      <div className="flex items-start gap-3 p-8 sm:max-w-md">
        <p className="text-fg-default text-sm">
          <strong>Southpaw</strong>: GOV.UK-level rigour with shadcn’s ergonomics.
        </p>
        <CopyButton value={html} format="text/html" context="quote" />
      </div>
    );
  },
};

/* ============================================================
 * CUSTOMISING
 * ============================================================ */

export const CustomIcons: Story = {
  name: "Custom icons and labels",
  render: () => (
    <div className="flex items-center gap-4 p-8">
      <CopyButton
        value="x"
        context="note"
        icons={{
          copy: <ClipboardTextIcon aria-hidden="true" />,
          copied: <CheckCircleIcon aria-hidden="true" />,
        }}
      />
      <CopyButton
        value="x"
        label
        variant="outline"
        context="cyswllt"
        labels={{
          copy: "Copïo",
          copied: "Wedi copïo",
          copyFailed: "Methwyd copïo",
          failedHint: (s) => `Dewiswch y testun a phwyswch ${s}`,
        }}
      />
    </div>
  ),
};

export const Headless: Story = {
  name: "Your own UI (hook)",
  render: function Render() {
    const { copy, status } = useCopyToClipboard();
    return (
      <div className="p-8">
        <Button variant="outline" onClick={() => copy("npx southpawui add copy-button")}>
          {status === "copied" ? "Command copied" : "Copy install command"}
        </Button>
      </div>
    );
  },
};

export const InDescriptionList: Story = {
  name: "In a DescriptionList",
  render: () => (
    <div className="p-8 sm:max-w-md">
      <DescriptionList.Root>
        <DescriptionList.Item>
          <DescriptionList.Term>Email</DescriptionList.Term>
          <DescriptionList.Details copyable>sarah@example.com</DescriptionList.Details>
        </DescriptionList.Item>
        <DescriptionList.Item>
          <DescriptionList.Term>API key</DescriptionList.Term>
          <DescriptionList.Details copyable="sk_live_51NzQ8yGfE2">
            sk_live_•••
          </DescriptionList.Details>
        </DescriptionList.Item>
      </DescriptionList.Root>
    </div>
  ),
};

/* ============================================================
 * RTL, DENSITY, THEMES
 * ============================================================ */

export const RightToLeft: Story = {
  play: pressAll,
  render: () => (
    <div dir="rtl" lang="ar" className="flex items-center gap-4 p-8 pt-14">
      <CopyButton value="x" context="المفتاح" labels={{ copy: "نسخ", copied: "تم النسخ" }} />
      <CopyButton
        {...stateProps("copied")}
        context="المفتاح"
        labels={{ copy: "نسخ", copied: "تم النسخ" }}
      />
      <CopyButton value="x" label context="الرابط" labels={{ copy: "نسخ", copied: "تم النسخ" }} />
    </div>
  ),
};

export const Density: Story = {
  render: () => (
    <ul className="grid gap-8 p-8 sm:grid-cols-3">
      {(["compact", "default", "comfortable"] as const).map((density) => (
        <li key={density} data-density={density} className="flex flex-col gap-3">
          <Label>{density}</Label>
          <div className="flex items-center gap-2">
            {(["sm", "md", "lg"] as const).map((size) => (
              <CopyButton key={size} value="x" context={`${density} ${size}`} size={size} />
            ))}
          </div>
          <CopyButton
            value="x"
            label
            variant="outline"
            context={`${density} label`}
            className="self-start"
          />
        </li>
      ))}
    </ul>
  ),
};

export const Themes: Story = {
  play: pressAll,
  render: () => (
    <div className="flex flex-col gap-6">
      {(["light", "dark", "high-contrast"] as const).map((theme) => (
        <section
          key={theme}
          data-theme={theme}
          aria-label={theme}
          className="bg-surface-base text-fg-default flex flex-col gap-6 rounded-lg p-6 pt-10"
        >
          <Label>{theme}</Label>
          <StateMatrix variant="ghost" />
          <StateMatrix variant="outline" />
        </section>
      ))}
    </div>
  ),
};
