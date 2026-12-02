import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { SizeProvider } from "./SizeProvider";
import { Input } from "../Input/Input";
import { NumberField } from "../NumberField/NumberField";
import { Field } from "../Field/Field";
import { Form } from "../Form/Form";
import { Button } from "../Button/Button";
import { Toggle } from "../Toggle/Toggle";
import { Slider } from "../Slider/Slider";

const meta: Meta<typeof SizeProvider> = {
  title: "Components/SizeProvider",
  component: SizeProvider,
  parameters: {
    docs: {
      description: {
        component:
          "Sets a default `size` (sm, md or lg) for every sized control inside: Input, NumberField, Combobox, Autocomplete, OTPField, Slider, Button and Toggle. It renders no element. The nearest sized container wins (a Form.Root, Field.Root or ButtonGroup with its own `size`), and a control's own `size` wins over everything. Density sets how tall each size is.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof SizeProvider>;

const SIZES = ["sm", "md", "lg"] as const;
const STATES = ["default", "valid", "error", "disabled"] as const;
type State = (typeof STATES)[number];

const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="text-fg-muted text-xs font-semibold uppercase tracking-wide">{children}</p>
);

/** A few sized controls in one state; none sets a size, so all follow the provider. */
function Sampler({ state, id }: { state: State; id: string }) {
  const invalid = state === "error";
  const disabled = state === "disabled";
  const valid = state === "valid";
  return (
    <div className="flex flex-col gap-3">
      <Field.Root invalid={invalid} disabled={disabled}>
        <Field.Label>Email ({id})</Field.Label>
        <Input
          purpose="email"
          valid={valid}
          defaultValue={state === "default" ? undefined : "sarah@example.com"}
        />
        {invalid && <Field.Error>Enter an email address like name@example.com.</Field.Error>}
      </Field.Root>
      <Field.Root invalid={invalid} disabled={disabled}>
        <Field.Label>Quantity ({id})</Field.Label>
        <NumberField.Root defaultValue={2} valid={valid}>
          <NumberField.Group />
        </NumberField.Root>
        {invalid && <Field.Error>Enter a quantity from 1 to 10.</Field.Error>}
      </Field.Root>
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={disabled}>Save</Button>
        <Button variant="outline" disabled={disabled}>
          Cancel
        </Button>
        <Toggle label="Bold" disabled={disabled} />
      </div>
    </div>
  );
}

/* ============================================================
 * DEFAULT
 * ============================================================ */

export const Default: Story = {
  render: () => (
    <div className="sm:max-w-md">
      <SizeProvider size="lg">
        <Form.Root aria-label="Profile" errorSummary={false}>
          <Field.Root>
            <Field.Label>Full name</Field.Label>
            <Input autoComplete="name" />
          </Field.Root>
          <Field.Root>
            <Field.Label>Team size</Field.Label>
            <NumberField.Root defaultValue={4} min={1}>
              <NumberField.Group />
            </NumberField.Root>
          </Field.Root>
          <Slider.Root defaultValue={60}>
            <Slider.Header>
              <Slider.Label>Volume</Slider.Label>
              <Slider.Value />
            </Slider.Header>
          </Slider.Root>
          <Form.Submit>Save profile</Form.Submit>
        </Form.Root>
      </SizeProvider>
    </div>
  ),
};

/* ============================================================
 * NESTING — the nearest sized container wins
 * ============================================================ */

export const Nesting: Story = {
  name: "Nearest wins",
  render: () => (
    <div className="flex flex-col gap-6 sm:max-w-md">
      <SizeProvider size="lg">
        <Field.Root>
          <Field.Label>From the SizeProvider (lg)</Field.Label>
          <Input />
        </Field.Root>
        <Form.Root size="sm" aria-label="Nested" errorSummary={false} className="mt-6">
          <Field.Root>
            <Field.Label>From a Form inside it (sm)</Field.Label>
            <Input />
          </Field.Root>
          <Field.Root size="md">
            <Field.Label>From a Field inside the Form (md)</Field.Label>
            <Input />
          </Field.Root>
          <Field.Root>
            <Field.Label>The control&apos;s own size (lg)</Field.Label>
            <Input size="lg" />
          </Field.Root>
          <SizeProvider size="md">
            <Field.Root>
              <Field.Label>An inner SizeProvider (md)</Field.Label>
              <Input />
            </Field.Root>
          </SizeProvider>
        </Form.Root>
      </SizeProvider>
    </div>
  ),
};

/* ============================================================
 * STATES — every state at every size
 * ============================================================ */

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      {STATES.map((state) => (
        <section key={state} aria-label={state} className="flex flex-col gap-3">
          <Label>{state}</Label>
          <ul className="grid gap-6 lg:grid-cols-3">
            {SIZES.map((size) => (
              <li key={size} className="flex min-w-0 flex-col gap-2">
                <p className="text-fg-muted text-xs">SizeProvider size=&quot;{size}&quot;</p>
                <SizeProvider size={size}>
                  <Sampler state={state} id={`${state} ${size}`} />
                </SizeProvider>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  ),
};

/* ============================================================
 * DENSITY — size and density are separate axes
 * ============================================================ */

export const Density: Story = {
  parameters: { density: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-10">
      {(["compact", "default", "comfortable"] as const).map((density) => (
        <section key={density} data-density={density} aria-label={density}>
          <Label>{density}</Label>
          <ul className="mt-3 grid gap-6 lg:grid-cols-3">
            {SIZES.map((size) => (
              <li key={size} className="flex min-w-0 flex-col gap-2">
                <p className="text-fg-muted text-xs">size=&quot;{size}&quot;</p>
                <SizeProvider size={size}>
                  <Sampler state="default" id={`${density} ${size}`} />
                </SizeProvider>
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
          className="bg-surface-base text-fg-default flex flex-col gap-8 rounded-lg p-6"
        >
          <Label>{theme}</Label>
          {STATES.map((state) => (
            <div key={state} className="flex flex-col gap-3">
              <p className="text-fg-muted text-xs">{state}</p>
              <ul className="grid gap-6 lg:grid-cols-3">
                {SIZES.map((size) => (
                  <li key={size} className="flex min-w-0 flex-col gap-2">
                    <p className="text-fg-muted text-xs">size=&quot;{size}&quot;</p>
                    <SizeProvider size={size}>
                      <Sampler state={state} id={`${theme} ${state} ${size}`} />
                    </SizeProvider>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  ),
};
