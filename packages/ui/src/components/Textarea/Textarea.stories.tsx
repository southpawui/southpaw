import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Textarea } from "./Textarea";
import { Field } from "../Field/Field";
import { Form } from "../Form/Form";
import { Input } from "../Input/Input";

const meta: Meta<typeof Textarea> = {
  title: "Components/Textarea",
  component: Textarea,
};

export default meta;
type Story = StoryObj<typeof Textarea>;

/* ============================================================
 * DEFAULT
 * ============================================================ */

export const Default: Story = {
  render: () => (
    <div className="flex flex-col gap-8 sm:max-w-lg">
      <Field.Root>
        <Field.Label>Message</Field.Label>
        <Textarea placeholder="Write your message..." />
        <Field.Description>Plain text only. No formatting.</Field.Description>
      </Field.Root>

      <Field.Root>
        <Field.Label required>Feedback</Field.Label>
        <Textarea placeholder="What could we improve?" rows={5} />
      </Field.Root>
    </div>
  ),
};

/* ============================================================
 * AUTOSIZE — grows with content
 * ============================================================ */

export const Autosize: Story = {
  render: () => (
    <div className="flex flex-col gap-8 sm:max-w-lg">
      <Field.Root>
        <Field.Label>Auto-growing textarea</Field.Label>
        <Textarea autosize placeholder="Start typing — I'll grow to fit your content..." />
        <Field.Description>Uses CSS field-sizing: content. No JavaScript.</Field.Description>
      </Field.Root>

      <Field.Root>
        <Field.Label>With initial content</Field.Label>
        <Textarea autosize defaultValue={"Line one\nLine two\nLine three\nLine four\nLine five"} />
      </Field.Root>
    </div>
  ),
};

/* ============================================================
 * CHARACTER COUNT — composing with Field.CharacterCount
 * ============================================================ */

function CharacterCountDemo() {
  const [value, setValue] = useState("");
  const max = 200;
  return (
    <Field.Root>
      <div className="flex items-baseline justify-between">
        <Field.Label>Bio</Field.Label>
        <Field.CharacterCount current={value.length} max={max} />
      </div>
      <Textarea
        autosize
        placeholder="Tell us about yourself..."
        maxLength={max}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <Field.Description>Displayed on your public profile.</Field.Description>
    </Field.Root>
  );
}

export const CharacterCount: Story = {
  render: () => (
    <div className="sm:max-w-lg">
      <CharacterCountDemo />
    </div>
  ),
};

/* ============================================================
 * Every state at every size (States, Themes; GEO-991)
 * ============================================================ */

const SIZES = ["sm", "md", "lg"] as const;
const STATES = [
  "default",
  "with value",
  "valid",
  "warning",
  "error",
  "disabled",
  "read-only",
] as const;

const VALUE = "I'm a design engineer who builds accessible component libraries.";

function StateMatrix({ prefix = "" }: { prefix?: string }) {
  return (
    <div className="flex flex-col gap-6">
      {STATES.map((state) => (
        <section key={state} aria-label={`${prefix}${state}`}>
          <p className="text-fg-muted mb-2 text-xs font-medium uppercase tracking-wide">{state}</p>
          <ul className="grid gap-4 lg:grid-cols-3">
            {SIZES.map((size) => (
              <li key={size} className="min-w-0">
                <Field.Root
                  invalid={state === "error"}
                  warning={state === "warning"}
                  disabled={state === "disabled"}
                >
                  <Field.Label>
                    Bio ({prefix}
                    {state}, {size})
                  </Field.Label>
                  <Textarea
                    size={size}
                    rows={2}
                    valid={state === "valid"}
                    readOnly={state === "read-only"}
                    placeholder="Tell us about yourself..."
                    defaultValue={state === "default" ? undefined : state === "error" ? "x" : VALUE}
                  />
                  {state === "error" && <Field.Error>Write at least 10 characters.</Field.Error>}
                  {state === "warning" && (
                    <Field.Warning>Bios over 60 characters may be cut short.</Field.Warning>
                  )}
                </Field.Root>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ============================================================
 * STATES
 * ============================================================ */

export const States: Story = {
  render: () => <StateMatrix />,
};

/* ============================================================
 * SIZES (GEO-991): text and padding match Input
 * ============================================================ */

export const Sizes: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "`size` sets the text and padding to match an Input of the same size. Height still comes from `rows` or `autosize`; one row is exactly as tall as the Input beside it.",
      },
    },
  },
  render: () => (
    <ul className="flex flex-col gap-8 sm:max-w-lg">
      {SIZES.map((size) => (
        <li key={size} className="flex flex-col gap-3">
          <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">
            size=&quot;{size}&quot;
          </p>
          <div className="grid grid-cols-2 items-start gap-3">
            <Input size={size} aria-label={`Input ${size}`} defaultValue="One line" />
            <Textarea
              size={size}
              rows={1}
              aria-label={`One-row textarea ${size}`}
              defaultValue="One line"
            />
          </div>
          <Textarea size={size} aria-label={`Textarea ${size}`} defaultValue={VALUE} />
        </li>
      ))}
    </ul>
  ),
};

/* ============================================================
 * SIZE CASCADE (GEO-989): Form → Field → the Textarea's own size
 * ============================================================ */

export const SizeCascade: Story = {
  name: "Size cascade",
  render: () => (
    <div className="sm:max-w-lg">
      <Form.Root size="lg" aria-label="Size cascade" errorSummary={false}>
        <Field.Root>
          <Field.Label>From the Form (lg)</Field.Label>
          <Textarea rows={2} />
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>Field override (sm)</Field.Label>
          <Textarea rows={2} />
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>Own size inside the sm Field (md)</Field.Label>
          <Textarea rows={2} size="md" />
        </Field.Root>
      </Form.Root>
    </div>
  ),
};

/* ============================================================
 * RESIZE — control resize behavior
 * ============================================================ */

export const Resize: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {(["vertical", "horizontal", "both", "none"] as const).map((r) => (
        <Field.Root key={r}>
          <Field.Label>resize=&quot;{r}&quot;</Field.Label>
          <Textarea resize={r} placeholder={`Resize: ${r}`} />
        </Field.Root>
      ))}
    </div>
  ),
};

/* ============================================================
 * DENSITY
 * ============================================================ */

export const Density: Story = {
  parameters: { density: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-10">
      {(["compact", "default", "comfortable"] as const).map((density) => (
        <section key={density} data-density={density} aria-label={density}>
          <p className="text-fg-muted mb-3 text-xs font-medium uppercase tracking-wide">
            {density}
          </p>
          <ul className="grid gap-4 lg:grid-cols-3">
            {SIZES.map((size) => (
              <li key={size} className="flex min-w-0 flex-col gap-2">
                <Field.Root>
                  <Field.Label>
                    Message ({density}, {size})
                  </Field.Label>
                  <Textarea size={size} rows={2} placeholder="Write something..." />
                  <Field.Description>Hint text.</Field.Description>
                </Field.Root>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  ),
};

/* ============================================================
 * THEMES
 * ============================================================ */

export const Themes: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {(["light", "dark", "high-contrast"] as const).map((theme) => (
        <section
          key={theme}
          data-theme={theme}
          aria-label={theme}
          className="bg-surface-base text-fg-default rounded-lg p-6"
        >
          <p className="text-fg-muted mb-4 text-xs font-medium uppercase tracking-wide">{theme}</p>
          <StateMatrix prefix={`${theme} `} />
        </section>
      ))}
    </div>
  ),
};
