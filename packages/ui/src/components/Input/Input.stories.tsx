import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Input } from "./Input";
import { Kbd } from "../Kbd/Kbd";
import { Field } from "../Field/Field";
import { Button } from "../Button/Button";
import {
  XIcon,
  MagnifyingGlassIcon,
  CreditCardIcon,
  CheckIcon,
  CopyIcon,
  CaretDownIcon,
  PaperPlaneRightIcon,
  LinkIcon,
  AtIcon,
} from "@phosphor-icons/react";
import { Spinner } from "../Spinner/Spinner";
import { Badge } from "../Badge/Badge";

const meta: Meta<typeof Input> = {
  title: "Components/Input",
  component: Input,
};

export default meta;
type Story = StoryObj<typeof Input>;

/* ---- Shared set of inputs for consistent demos ---- */
function InputSet({
  labelSuffix = "",
  ...props
}: { labelSuffix?: string } & Record<string, unknown> = {}) {
  return (
    <div className="flex flex-col gap-3">
      <Input placeholder="Default" aria-label={`Default${labelSuffix}`} {...props} />
      <Input.Phone aria-label={`Phone number${labelSuffix}`} {...props} />
      <Input.Card aria-label={`Card number${labelSuffix}`} {...props} />
      <Input.Password aria-label={`Password${labelSuffix}`} {...props} />
      <Input purpose="currency" prepend="£" aria-label={`Price${labelSuffix}`} {...props} />
    </div>
  );
}

/* ---- Every variant × every state × every size (States, Themes) ---- */
const SIZES = ["sm", "md", "lg"] as const;
const STATES = ["default", "valid", "warning", "error", "disabled"] as const;
type State = (typeof STATES)[number];

const VARIANTS: {
  label: string;
  render: (p: { size: (typeof SIZES)[number]; state: State }) => React.ReactNode;
}[] = [
  {
    label: "Email",
    render: ({ size, state }) => (
      <Input
        size={size}
        purpose="email"
        valid={state === "valid"}
        defaultValue={
          state === "default" ? undefined : state === "error" ? "george@" : "george@example.com"
        }
      />
    ),
  },
  {
    label: "Price",
    render: ({ size, state }) => (
      <Input
        size={size}
        purpose="currency"
        prepend="£"
        valid={state === "valid"}
        defaultValue={state === "default" ? undefined : "12.50"}
      />
    ),
  },
  {
    label: "Phone",
    render: ({ size, state }) => (
      <Input.Phone
        size={size}
        valid={state === "valid"}
        defaultValue={state === "default" ? undefined : "07911 123456"}
      />
    ),
  },
  {
    label: "Card number",
    render: ({ size, state }) => (
      <Input.Card
        size={size}
        valid={state === "valid"}
        defaultValue={state === "default" ? undefined : "4242 4242 4242 4242"}
      />
    ),
  },
  {
    label: "Password",
    render: ({ size, state }) => (
      <Input.Password
        size={size}
        valid={state === "valid"}
        defaultValue={state === "default" ? undefined : "Str0ngP@ss!"}
      />
    ),
  },
];

/** One state: a column per size, every variant in each. */
function StateBySize({ state, prefix = "" }: { state: State; prefix?: string }) {
  return (
    <section aria-label={`${prefix}${state}`}>
      <p className="text-fg-muted mb-3 text-xs font-medium uppercase tracking-wide">{state}</p>
      <ul className="grid gap-6 lg:grid-cols-3">
        {SIZES.map((size) => (
          <li key={size} className="flex min-w-0 flex-col gap-3">
            <p className="text-fg-muted text-xs">size=&quot;{size}&quot;</p>
            {VARIANTS.map((v) => (
              <Field.Root
                key={v.label}
                invalid={state === "error"}
                warning={state === "warning"}
                disabled={state === "disabled"}
              >
                <Field.Label>{v.label}</Field.Label>
                {v.render({ size, state })}
                {state === "error" && (
                  <Field.Error>Check your {v.label.toLowerCase()}.</Field.Error>
                )}
                {/* GEO-955: a warning that doesn't block, read with the control */}
                {state === "warning" && (
                  <Field.Warning>Double-check your {v.label.toLowerCase()}.</Field.Warning>
                )}
              </Field.Root>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ============================================================
 * PURPOSE — simple semantic types
 * ============================================================ */

export const Purpose: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Identity</p>
        <div className="flex flex-wrap gap-4">
          <Field.Root>
            <Field.Label>Full name</Field.Label>
            <Input purpose="name" />
          </Field.Root>
          <Field.Root>
            <Field.Label>First name</Field.Label>
            <Input purpose="given-name" />
          </Field.Root>
          <Field.Root>
            <Field.Label>Last name</Field.Label>
            <Input purpose="family-name" />
          </Field.Root>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Contact</p>
        <div className="flex flex-wrap gap-4">
          <Field.Root>
            <Field.Label>Email</Field.Label>
            <Input purpose="email" />
          </Field.Root>
          <Field.Root>
            <Field.Label>Phone</Field.Label>
            <Input.Phone />
          </Field.Root>
          <Field.Root>
            <Field.Label>Website</Field.Label>
            <Input purpose="url" />
          </Field.Root>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Address</p>
        <Field.Root>
          <Field.Label>Street address</Field.Label>
          <Input purpose="address" />
        </Field.Root>
        <div className="flex flex-wrap gap-4">
          <Field.Root>
            <Field.Label>City</Field.Label>
            <Input purpose="city" />
          </Field.Root>
          <Field.Root>
            <Field.Label>Postcode</Field.Label>
            <Input purpose="postcode" />
          </Field.Root>
          <Field.Root>
            <Field.Label>Country</Field.Label>
            <Input purpose="country" />
          </Field.Root>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Payment</p>
        <Field.Root>
          <Field.Label>Card number</Field.Label>
          <Input.Card />
        </Field.Root>
        <div className="flex flex-wrap gap-4">
          <Field.Root>
            <Field.Label>Expiry</Field.Label>
            <Input.Card field="expiry" />
          </Field.Root>
          <Field.Root>
            <Field.Label>CVV</Field.Label>
            <Input.Card field="cvv" />
          </Field.Root>
          <Field.Root>
            <Field.Label>Price</Field.Label>
            <Input purpose="currency" prepend="£" />
          </Field.Root>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Auth</p>
        <div className="flex flex-wrap gap-4">
          <Field.Root>
            <Field.Label>Password</Field.Label>
            <Input.Password />
          </Field.Root>
          <Field.Root>
            <Field.Label>Search</Field.Label>
            <Input
              purpose="search"
              append={
                <Button
                  size="icon"
                  variant="ghost"
                  icon={<XIcon />}
                  srOnly="Clear"
                  className="h-[calc(var(--sp-input-height)-8px)] w-[calc(var(--sp-input-height)-8px)] rounded-[calc(var(--radius-DEFAULT)-4px)]"
                />
              }
            />
          </Field.Root>
        </div>
      </div>
    </div>
  ),
};

/* ============================================================
 * RESTRICTIONS
 * ============================================================ */

export const Restrictions: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Field.Root>
        <Field.Label>Phone (UK only)</Field.Label>
        <Input.Phone allowedCountries={["GB"]} />
      </Field.Root>
      <Field.Root>
        <Field.Label>Phone (UK, US, FR)</Field.Label>
        <Input.Phone allowedCountries={["GB", "US", "FR"]} />
      </Field.Root>
      <Field.Root>
        <Field.Label>Card (Visa + Mastercard only)</Field.Label>
        <Input.Card allowedBrands={["visa", "mastercard"]} />
      </Field.Root>
    </div>
  ),
};

/* ============================================================
 * STATES
 * ============================================================ */

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      {STATES.map((state) => (
        <StateBySize key={state} state={state} />
      ))}
    </div>
  ),
};

/* ============================================================
 * SIZES (GEO-954)
 * ============================================================ */

export const Sizes: Story = {
  render: () => (
    <ul className="flex flex-col gap-8 sm:max-w-lg">
      {SIZES.map((size) => (
        <li key={size} className="flex flex-col gap-3">
          <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">
            size=&quot;{size}&quot;
          </p>
          <Input
            size={size}
            prepend={<MagnifyingGlassIcon />}
            placeholder="Search…"
            aria-label={`Search ${size}`}
          />
          <Input
            size={size}
            prepend="https://"
            append=".com"
            placeholder="domain"
            aria-label={`Domain ${size}`}
          />
          <Input
            size={size}
            prepend={<MagnifyingGlassIcon />}
            append={
              <Button
                label="Search"
                className="h-[calc(var(--sp-input-height)-8px)] rounded-[calc(var(--radius-DEFAULT)-4px)]"
              />
            }
            placeholder="With a button addon"
            aria-label={`Search with button ${size}`}
          />
          <Input.Password size={size} aria-label={`Password ${size}`} />
          <Input.Phone size={size} aria-label={`Phone ${size}`} />
        </li>
      ))}
    </ul>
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
        <div key={density} data-density={density}>
          <p className="text-fg-muted mb-3 text-xs font-medium uppercase tracking-wide">
            {density}
          </p>
          <ul className="grid gap-6 lg:grid-cols-3">
            {SIZES.map((size) => (
              <li key={size} className="flex min-w-0 flex-col gap-2">
                <p className="text-fg-muted text-xs">size=&quot;{size}&quot;</p>
                <InputSet size={size} labelSuffix={` ${density} ${size}`} />
              </li>
            ))}
          </ul>
        </div>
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
        <div key={theme} data-theme={theme} className="bg-surface-base rounded-lg p-6">
          <p className="text-fg-muted mb-4 text-xs font-medium uppercase tracking-wide">{theme}</p>
          <div className="flex flex-col gap-8">
            {STATES.map((state) => (
              <StateBySize key={state} state={state} prefix={`${theme} `} />
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
};

/* ============================================================
 * CUSTOM — showcasing composability (shadcn InputGroup parity)
 * ============================================================ */

export const Custom: Story = {
  render: () => (
    <div className="flex flex-col gap-8 sm:max-w-md">
      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Icon addons</p>
        <div className="flex flex-col gap-3">
          <Input prepend={<MagnifyingGlassIcon />} placeholder="Search..." aria-label="Search" />
          <Input prepend={<LinkIcon />} placeholder="Enter URL" aria-label="URL" />
          <Input append={<CheckIcon />} placeholder="Validated input" aria-label="Validated" />
          <Input
            prepend={<CreditCardIcon />}
            append={<CheckIcon />}
            placeholder="Both sides"
            aria-label="Both"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Text addons</p>
        <div className="flex flex-col gap-3">
          <Input prepend="$" placeholder="0.00" aria-label="Price USD" />
          <Input append=".com" placeholder="yoursite" aria-label="Domain" />
          <Input prepend="@" placeholder="username" aria-label="Username" />
          <Input prepend="https://" append=".com" placeholder="domain" aria-label="Full domain" />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Button addons</p>
        <div className="flex flex-col gap-3">
          <Input
            prepend={<MagnifyingGlassIcon />}
            append={
              <Button
                label="Search"
                className="h-[calc(var(--sp-input-height)-8px)] rounded-[calc(var(--radius-DEFAULT)-4px)]"
              />
            }
            placeholder="Search..."
            aria-label="Search with button"
          />
          <Input
            append={
              <Button
                label="Send"
                icon={<PaperPlaneRightIcon />}
                className="h-[calc(var(--sp-input-height)-8px)] rounded-[calc(var(--radius-DEFAULT)-4px)]"
              />
            }
            placeholder="Type a message..."
            aria-label="Message"
          />
          <Input
            prepend={
              <Button
                label="Filter"
                icon={<CaretDownIcon />}
                iconPosition="end"
                variant="ghost"
                className="h-[calc(var(--sp-input-height)-8px)] rounded-[calc(var(--radius-DEFAULT)-4px)]"
              />
            }
            placeholder="Search in category..."
            aria-label="Filtered search"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Command palette</p>
        <Input
          prepend={<MagnifyingGlassIcon />}
          append={<Kbd keys="Mod+K" size="sm" variant="subtle" />}
          placeholder="Search..."
          aria-label="Command palette"
        />
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Saving state</p>
        <Input
          append={
            <span className="text-fg-muted flex items-center gap-1.5 text-xs">
              <Spinner /> Saving...
            </span>
          }
          defaultValue="george@example.com"
          aria-label="Saving"
          readOnly
        />
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">With badge</p>
        <Input
          prepend={<AtIcon />}
          append={<Badge variant="info">Required</Badge>}
          placeholder="email@company.com"
          aria-label="Email with badge"
        />
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">
          Copy to clipboard
        </p>
        <Input
          defaultValue="npm install @southpawui/ui"
          readOnly
          append={
            <Button
              size="icon"
              variant="ghost"
              icon={<CopyIcon />}
              srOnly="Copy to clipboard"
              className="h-[calc(var(--sp-input-height)-8px)] w-[calc(var(--sp-input-height)-8px)] rounded-[calc(var(--radius-DEFAULT)-4px)]"
            />
          }
          aria-label="Install command"
        />
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-fg-muted text-xs font-medium uppercase tracking-wide">Invite by email</p>
        <Input
          purpose="email"
          append={
            <Button
              label="Invite"
              className="h-[calc(var(--sp-input-height)-8px)] rounded-[calc(var(--radius-DEFAULT)-4px)]"
            />
          }
        />
      </div>
    </div>
  ),
};
