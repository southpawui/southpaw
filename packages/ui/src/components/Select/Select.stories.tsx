import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Select } from "./Select";
import { Field } from "../Field/Field";
import { Form } from "../Form/Form";

const meta: Meta = {
  title: "Components/Select",
  parameters: {
    docs: {
      description: {
        component: [
          "A single or multiple choice from a list. `size` (sm, md, lg) sets the trigger height, text and list rows; it defaults to the nearest sized Form, Field, ButtonGroup or SizeProvider.",
          "",
          "> **Pass `items` when the Select starts with a value.** The list isn't mounted until it first opens, so `Select.Value` can't read an item's label before then: a `defaultValue` or `value` shows raw (\"cherry\", not \"Cherry\") unless `Select.Root` gets `items` (a `{ value: label }` map or `[{ value, label }]`), an `itemToStringLabel`, or object values with a `label`. In development, Select warns in the console when it can't find a label.",
          "",
          "```tsx",
          'const fruits = { apple: "Apple", cherry: "Cherry" };',
          "",
          '<Select.Root items={fruits} defaultValue="cherry">',
          "  <Select.Trigger><Select.Value /></Select.Trigger>",
          "  …",
          "</Select.Root>",
          "```",
        ].join("\n"),
      },
    },
  },
};

export default meta;
type Story = StoryObj;

/*
 * Labels for the values. Select.Value shows the label only when Select.Root gets `items`: the
 * items aren't mounted until the popup first opens, so without it a preset value shows raw
 * ("cherry", not "Cherry"). Base UI's documented API; every story with a value passes it.
 */
const FRUITS = {
  apple: "Apple",
  banana: "Banana",
  cherry: "Cherry",
  grape: "Grape",
  mango: "Mango",
};
const REGIONS = { europe: "Europe", americas: "Americas", asia: "Asia Pacific" };

/* ---- Shared helper to reduce boilerplate ---- */
function SelectItem({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <Select.Item value={value}>
      <Select.ItemIndicator />
      <Select.ItemText>{children}</Select.ItemText>
    </Select.Item>
  );
}

function FruitSelect(props?: Record<string, unknown>) {
  return (
    <Select.Root items={FRUITS} {...props}>
      <Select.Trigger>
        <Select.Value placeholder="Select a fruit..." />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              <SelectItem value="apple">Apple</SelectItem>
              <SelectItem value="banana">Banana</SelectItem>
              <SelectItem value="cherry">Cherry</SelectItem>
              <SelectItem value="grape">Grape</SelectItem>
              <SelectItem value="mango">Mango</SelectItem>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/* ============================================================
 * DEFAULT
 * ============================================================ */

export const Default: Story = {
  render: () => (
    <div className="flex flex-col gap-6 sm:max-w-md">
      <Field.Root>
        <Field.Label>Favourite fruit</Field.Label>
        <FruitSelect />
      </Field.Root>

      <Field.Root>
        <Field.Label>With description</Field.Label>
        <FruitSelect />
        <Field.Description>Choose your preferred fruit for the weekly box.</Field.Description>
      </Field.Root>

      <Field.Root>
        <Field.Label>Item-aligned (native feel)</Field.Label>
        <Select.Root items={FRUITS} defaultValue="cherry">
          <Select.Trigger>
            <Select.Value placeholder="Select a fruit..." />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner alignItemWithTrigger>
              <Select.Popup>
                <Select.List>
                  <SelectItem value="apple">Apple</SelectItem>
                  <SelectItem value="banana">Banana</SelectItem>
                  <SelectItem value="cherry">Cherry</SelectItem>
                  <SelectItem value="grape">Grape</SelectItem>
                  <SelectItem value="mango">Mango</SelectItem>
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <Field.Description>
          Popup overlays the trigger with the selected item aligned.
        </Field.Description>
      </Field.Root>
    </div>
  ),
};

/* ============================================================
 * GROUPED
 * ============================================================ */

export const Grouped: Story = {
  render: () => (
    <div className="sm:max-w-md">
      <Field.Root>
        <Field.Label>Food preference</Field.Label>
        <Select.Root>
          <Select.Trigger>
            <Select.Value placeholder="Select a food..." />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.List>
                  <Select.Group>
                    <Select.GroupLabel>Fruits</Select.GroupLabel>
                    <SelectItem value="apple">Apple</SelectItem>
                    <SelectItem value="banana">Banana</SelectItem>
                    <SelectItem value="cherry">Cherry</SelectItem>
                  </Select.Group>
                  <Select.Separator />
                  <Select.Group>
                    <Select.GroupLabel>Vegetables</Select.GroupLabel>
                    <SelectItem value="carrot">Carrot</SelectItem>
                    <SelectItem value="broccoli">Broccoli</SelectItem>
                    <SelectItem value="spinach">Spinach</SelectItem>
                  </Select.Group>
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </Field.Root>
    </div>
  ),
};

/* ============================================================
 * CLEARABLE
 * ============================================================ */

function ClearableDemo() {
  const [value, setValue] = useState<string | null>("cherry");
  return (
    <Field.Root>
      <Field.Label>Favourite fruit</Field.Label>
      <Select.Root items={FRUITS} value={value} onValueChange={setValue}>
        <Select.Trigger onClear={value ? () => setValue(null) : undefined}>
          <Select.Value placeholder="Select a fruit..." />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.List>
                <SelectItem value="apple">Apple</SelectItem>
                <SelectItem value="banana">Banana</SelectItem>
                <SelectItem value="cherry">Cherry</SelectItem>
                <SelectItem value="grape">Grape</SelectItem>
                <SelectItem value="mango">Mango</SelectItem>
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Field.Description>Click the X to clear your selection.</Field.Description>
    </Field.Root>
  );
}

export const Clearable: Story = {
  render: () => (
    <div className="sm:max-w-md">
      <ClearableDemo />
    </div>
  ),
};

/* ============================================================
 * READ-ONLY
 * ============================================================ */

export const ReadOnly: Story = {
  render: () => (
    <div className="sm:max-w-md">
      <Field.Root>
        <Field.Label>Assigned region</Field.Label>
        <Select.Root items={REGIONS} defaultValue="europe" readOnly>
          <Select.Trigger>
            <Select.Value />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.List>
                  <SelectItem value="europe">Europe</SelectItem>
                  <SelectItem value="americas">Americas</SelectItem>
                  <SelectItem value="asia">Asia Pacific</SelectItem>
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <Field.Description>
          Your region is set by your organisation. Contact support to change it.
        </Field.Description>
      </Field.Root>
    </div>
  ),
};

/* ============================================================
 * LONG LIST — virtual scrolling
 * ============================================================ */

const COUNTRIES = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Cape Verde",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "Denmark",
  "Djibouti",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Estonia",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar",
  "Namibia",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Somalia",
  "South Africa",
  "South Korea",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Togo",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
];

export const LongList: Story = {
  render: () => (
    <div className="sm:max-w-md">
      <Field.Root>
        <Field.Label>Country</Field.Label>
        <Select.Root>
          <Select.Trigger>
            <Select.Value placeholder="Select a country..." />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.List virtualized>
                  {COUNTRIES.map((country) => (
                    <SelectItem key={country} value={country.toLowerCase().replace(/\s/g, "-")}>
                      {country}
                    </SelectItem>
                  ))}
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <Field.Description>
          {COUNTRIES.length} countries with CSS content-visibility optimisation.
        </Field.Description>
      </Field.Root>
    </div>
  ),
};

/* ============================================================
 * Every state at every size (States, Themes; GEO-990)
 * ============================================================ */

const SIZES = ["sm", "md", "lg"] as const;
const STATES = [
  "default",
  "with value",
  "clearable",
  "valid",
  "warning",
  "error",
  "disabled",
  "read-only",
] as const;
type State = (typeof STATES)[number];

function StateSelect({ state, size }: { state: State; size: (typeof SIZES)[number] }) {
  const [value, setValue] = useState<string | null>("banana");
  const preset =
    state === "default" || state === "error"
      ? undefined
      : state === "valid" || state === "warning"
        ? "mango"
        : state === "read-only"
          ? "cherry"
          : "banana";
  return (
    <Select.Root
      items={FRUITS}
      size={size}
      {...(state === "clearable" ? { value, onValueChange: setValue } : { defaultValue: preset })}
      readOnly={state === "read-only"}
      disabled={state === "disabled"}
    >
      <Select.Trigger
        valid={state === "valid"}
        onClear={state === "clearable" && value ? () => setValue(null) : undefined}
      >
        <Select.Value placeholder="Select a fruit..." />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {Object.entries(FRUITS).map(([v, label]) => (
                <SelectItem key={v} value={v}>
                  {label}
                </SelectItem>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/** One row per state, a column per size. */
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
                    Fruit ({prefix}
                    {state}, {size})
                  </Field.Label>
                  <StateSelect state={state} size={size} />
                  {state === "error" && <Field.Error>Choose a fruit.</Field.Error>}
                  {state === "warning" && (
                    <Field.Warning>Mango is out of season this week.</Field.Warning>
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
 * SIZES (GEO-990)
 * ============================================================ */

export const Sizes: Story = {
  render: () => (
    <ul className="flex flex-col gap-6 sm:max-w-md">
      {SIZES.map((size) => (
        <li key={size}>
          <Field.Root>
            <Field.Label>size=&quot;{size}&quot;</Field.Label>
            <StateSelect state="clearable" size={size} />
          </Field.Root>
        </li>
      ))}
    </ul>
  ),
};

/* ============================================================
 * SIZE CASCADE (GEO-989): Form → Field → the Select's own size
 * ============================================================ */

export const SizeCascade: Story = {
  name: "Size cascade",
  parameters: {
    docs: {
      description: {
        story:
          "`size` on a Form.Root, Field.Root, ButtonGroup or SizeProvider is the default here; the nearest one wins, and the Select's own `size` wins over all of them. A Field inside the Root counts too.",
      },
    },
  },
  render: () => (
    <div className="sm:max-w-md">
      <Form.Root size="lg" aria-label="Size cascade" errorSummary={false}>
        <Field.Root>
          <Field.Label>From the Form (lg)</Field.Label>
          <FruitSelect defaultValue="apple" />
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>Field override (sm)</Field.Label>
          <FruitSelect defaultValue="apple" />
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>Own size inside the sm Field (md)</Field.Label>
          <FruitSelect defaultValue="apple" size="md" />
        </Field.Root>
      </Form.Root>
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
              <li key={size} className="min-w-0">
                <Field.Root>
                  <Field.Label>
                    Fruit ({density}, {size})
                  </Field.Label>
                  <StateSelect state="clearable" size={size} />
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
