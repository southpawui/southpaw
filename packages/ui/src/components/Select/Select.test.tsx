import { render, screen } from "@testing-library/react";
import { Select } from "./Select";
import { Field } from "../Field/Field";
import { Form } from "../Form/Form";
import { ButtonGroup } from "../ButtonGroup/ButtonGroup";
import { SizeProvider } from "../SizeProvider/SizeProvider";

function renderSelect(props?: Record<string, unknown>, triggerProps?: Record<string, unknown>) {
  return render(
    <Select.Root {...props}>
      <Select.Trigger aria-label="Fruit" {...triggerProps}>
        <Select.Value placeholder="Select..." />
        <Select.Icon />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              <Select.Item value="apple">
                <Select.ItemIndicator />
                <Select.ItemText>Apple</Select.ItemText>
              </Select.Item>
              <Select.Item value="banana">
                <Select.ItemIndicator />
                <Select.ItemText>Banana</Select.ItemText>
              </Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>,
  );
}

describe("Select", () => {
  it("renders the trigger with data-slot", () => {
    const { container } = renderSelect();
    expect(container.querySelector("[data-slot='select-trigger']")).toBeInTheDocument();
  });

  it("renders placeholder text", () => {
    renderSelect();
    expect(screen.getByText("Select...")).toBeInTheDocument();
  });

  it("renders the chevron icon", () => {
    const { container } = renderSelect();
    expect(container.querySelector("[data-slot='select-icon']")).toBeInTheDocument();
  });

  it("has density-responsive height via control-height token", () => {
    const { container } = renderSelect();
    const trigger = container.querySelector("[data-slot='select-trigger']")!;
    // GEO-990: the height goes through --sp-select-height, which maps to the token
    expect(trigger.className).toContain("h-[var(--sp-select-height)]");
    expect(trigger.className).toContain("[--sp-select-height:var(--sp-control-height)]");
  });

  it("has focus ring class", () => {
    const { container } = renderSelect();
    const trigger = container.querySelector("[data-slot='select-trigger']")!;
    expect(trigger.className).toContain("sp-focus-ring");
  });

  it("has nested radius support", () => {
    const { container } = renderSelect();
    const trigger = container.querySelector("[data-slot='select-trigger']")!;
    expect(trigger.className).toContain("--sp-nested-radius");
  });

  it("applies valid border class when valid prop is set", () => {
    const { container } = renderSelect({}, { valid: true });
    const trigger = container.querySelector("[data-slot='select-trigger']")!;
    expect(trigger.className).toContain("border-success");
  });

  it("does not apply valid border when valid is not set", () => {
    const { container } = renderSelect();
    const trigger = container.querySelector("[data-slot='select-trigger']")!;
    expect(trigger.className).not.toContain("border-success");
  });

  it("has data-slot on value element", () => {
    const { container } = renderSelect();
    expect(container.querySelector("[data-slot='select-value']")).toBeInTheDocument();
  });

  it("accepts defaultValue prop without error", () => {
    const { container } = renderSelect({ defaultValue: "apple" });
    expect(container.querySelector("[data-slot='select-trigger']")).toBeInTheDocument();
  });

  it("forwards ref on trigger", () => {
    const ref = vi.fn();
    render(
      <Select.Root>
        <Select.Trigger ref={ref} aria-label="Test">
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
      </Select.Root>,
    );
    expect(ref).toHaveBeenCalled();
  });

  it("shows clear button when onClear is provided", () => {
    const onClear = vi.fn();
    render(
      <Select.Root defaultValue="apple">
        <Select.Trigger aria-label="Fruit" onClear={onClear} />
      </Select.Root>,
    );
    expect(screen.getByRole("button", { name: /clear/i })).toBeInTheDocument();
  });

  it("does not show clear button when onClear is not provided", () => {
    renderSelect();
    expect(screen.queryByRole("button", { name: /clear/i })).not.toBeInTheDocument();
  });

  it("applies read-only styling via data-readonly", () => {
    const { container } = render(
      <Select.Root readOnly defaultValue="apple">
        <Select.Trigger aria-label="Fruit">
          <Select.Value />
          <Select.Icon />
        </Select.Trigger>
      </Select.Root>,
    );
    const trigger = container.querySelector("[data-slot='select-trigger']")!;
    expect(trigger.className).toContain("data-[readonly]");
  });
});

describe("Select.List", () => {
  it("applies virtualized class when prop is set", () => {
    const { container } = render(
      <Select.Root defaultOpen>
        <Select.Trigger aria-label="Test">
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
        <Select.Positioner>
          <Select.Popup>
            <Select.List virtualized>
              <Select.Item value="a">
                <Select.ItemText>A</Select.ItemText>
              </Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Root>,
    );
    expect(container.querySelector("[data-slot='select-list']")!.className).toContain(
      "content-visibility",
    );
  });
});

describe("Select.Item", () => {
  it("has data-slot attribute", () => {
    const { container } = render(
      <Select.Root defaultOpen>
        <Select.Trigger aria-label="Test">
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              <Select.Item value="a">
                <Select.ItemText>Option A</Select.ItemText>
              </Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Root>,
    );
    expect(container.querySelector("[data-slot='select-item']")).toBeInTheDocument();
  });
});

describe("Select.ItemIndicator", () => {
  it("renders default check icon when no children provided", () => {
    const { container } = render(
      <Select.Root defaultOpen defaultValue="a">
        <Select.Trigger aria-label="Test">
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              <Select.Item value="a">
                <Select.ItemIndicator />
                <Select.ItemText>A</Select.ItemText>
              </Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Root>,
    );
    expect(container.querySelector("[data-slot='select-item-indicator'] svg")).toBeInTheDocument();
  });
});

/* ============================================================
 * A preset value shows its label (GEO-990: the "cherry" story bug)
 * ============================================================ */
describe("Select.Value with a preset value", () => {
  function Fruit(props: Partial<React.ComponentProps<typeof Select.Root>>) {
    return (
      <Select.Root defaultValue="cherry" {...props}>
        <Select.Trigger aria-label="Fruit">
          <Select.Value placeholder="Select a fruit..." />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.List>
                <Select.Item value="apple">
                  <Select.ItemText>Apple</Select.ItemText>
                </Select.Item>
                <Select.Item value="cherry">
                  <Select.ItemText>Cherry</Select.ItemText>
                </Select.Item>
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    );
  }

  it("shows the item's label, not the raw value, when Root gets `items`", () => {
    render(<Fruit items={{ apple: "Apple", cherry: "Cherry" }} />);
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    expect(trigger).toHaveTextContent("Cherry");
    expect(trigger).not.toHaveTextContent("cherry");
  });

  it("without `items`, Base UI can only show the raw value before the popup opens", () => {
    // Documents why every story with a preset value passes `items`
    render(<Fruit />);
    expect(screen.getByRole("combobox", { name: "Fruit" })).toHaveTextContent("cherry");
  });
});

/* ============================================================
 * Sizes (GEO-990)
 * ============================================================ */
describe("Select sizes", () => {
  const trigger = () => document.querySelector<HTMLElement>("[data-slot='select-trigger']")!;
  const popup = () => document.querySelector<HTMLElement>("[data-slot='select-popup']")!;

  it.each([
    ["sm", "[--sp-select-height:var(--sp-control-height-sm)]", "text-sm"],
    ["md", "[--sp-select-height:var(--sp-control-height)]", "text-sm"],
    ["lg", "[--sp-select-height:var(--sp-control-height-lg)]", "text-base"],
  ] as const)("size=%s: the trigger's token height and text size", (size, height, text) => {
    renderSelect({ size });
    expect(trigger()).toHaveAttribute("data-size", size);
    expect(trigger().className).toContain(height);
    expect(trigger().className).toContain(text);
  });

  it("the value inherits the trigger's text size", () => {
    renderSelect({ size: "lg" });
    expect(document.querySelector("[data-slot='select-value']")!.className).not.toMatch(
      /\btext-sm\b/,
    );
  });

  it("the chevron follows the text: 14px, 16px at lg", () => {
    renderSelect({ size: "md" });
    expect(
      trigger().querySelector("[data-slot='select-icon'] svg")!.getAttribute("class"),
    ).toContain("size-3.5");
  });

  it("the chevron is 16px at lg", () => {
    renderSelect({ size: "lg" });
    expect(
      trigger().querySelector("[data-slot='select-icon'] svg")!.getAttribute("class"),
    ).toContain("size-4");
  });

  it("list rows use Menu's sized rows and the highlight bar (WCAG 1.4.11)", () => {
    renderSelect({ size: "lg", defaultOpen: true });
    expect(popup()).toHaveAttribute("data-size", "lg");
    const row = screen.getByRole("option", { name: "Apple" });
    expect(row.className).toContain("min-h-[var(--sp-control-height)]");
    expect(row.className).toContain("text-base");
    // the 2px accent bar on the highlighted row
    expect(row.className).toMatch(/after:bg-accent/);
    expect(row.className).toContain("ps-10");
  });

  it("sm rows are the compact Menu rows", () => {
    renderSelect({ size: "sm", defaultOpen: true });
    expect(screen.getByRole("option", { name: "Apple" }).className).toContain(
      "min-h-[max(1.5rem,calc(var(--sp-control-height-sm)-0.25rem))]",
    );
  });

  it("the clear button is never under 24px and follows the trigger height", () => {
    renderSelect({ defaultValue: "apple", size: "sm" }, { onClear: () => {} });
    const clear = document.querySelector<HTMLElement>("[data-slot='select-clear']")!;
    expect(clear.className).toContain("!h-[max(1.5rem,calc(var(--sp-select-height)-1rem))]");
    expect(clear.className).toContain("!w-[max(1.5rem,calc(var(--sp-select-height)-1rem))]");
    expect(clear.className).not.toContain("!h-5");
  });

  it.each([
    ["sm", "[&_svg]:!size-3.5"],
    ["md", "[&_svg]:!size-3.5"],
    ["lg", "[&_svg]:!size-4"],
  ] as const)(
    "the clear X follows the chevron at %s (overrides Button's 20px icon slot)",
    (size, cls) => {
      renderSelect({ defaultValue: "apple", size }, { onClear: () => {} });
      const clear = document.querySelector<HTMLElement>("[data-slot='select-clear']")!;
      expect(clear.className).toContain(cls);
    },
  );
});

describe("Select size cascade (GEO-989, GEO-990)", () => {
  const sizeOf = () =>
    document.querySelector("[data-slot='select-trigger']")!.getAttribute("data-size");

  it("takes a Form's size, on the trigger and the list", () => {
    render(
      <Form.Root size="lg" errorSummary={false}>
        <Select.Root defaultOpen>
          <Select.Trigger aria-label="Fruit" />
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.List>
                  <Select.Item value="a">
                    <Select.ItemText>A</Select.ItemText>
                  </Select.Item>
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </Form.Root>,
    );
    expect(sizeOf()).toBe("lg");
    expect(document.querySelector("[data-slot='select-popup']")).toHaveAttribute("data-size", "lg");
  });

  it("a Field inside the Root sizes it (the Trigger reports it), and the list follows", () => {
    render(
      <Form.Root size="lg" errorSummary={false}>
        <Select.Root defaultOpen>
          <Field.Root size="sm">
            <Field.Label>Fruit</Field.Label>
            <Select.Trigger />
          </Field.Root>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.List>
                  <Select.Item value="a">
                    <Select.ItemText>A</Select.ItemText>
                  </Select.Item>
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </Form.Root>,
    );
    expect(sizeOf()).toBe("sm");
    expect(document.querySelector("[data-slot='select-popup']")).toHaveAttribute("data-size", "sm");
  });

  it("a Root inside a Field takes the Field's size; its own size beats it", () => {
    render(
      <>
        <Field.Root size="sm">
          <Field.Label>A</Field.Label>
          <Select.Root>
            <Select.Trigger />
          </Select.Root>
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>B</Field.Label>
          <Select.Root size="lg">
            <Select.Trigger />
          </Select.Root>
        </Field.Root>
      </>,
    );
    const sizes = [...document.querySelectorAll("[data-slot='select-trigger']")].map((t) =>
      t.getAttribute("data-size"),
    );
    expect(sizes).toEqual(["sm", "lg"]);
  });

  it("takes a ButtonGroup's and a SizeProvider's size", () => {
    render(
      <SizeProvider size="sm">
        <ButtonGroup.Root size="lg" aria-label="Filter">
          <Select.Root>
            <Select.Trigger aria-label="In group" />
          </Select.Root>
        </ButtonGroup.Root>
        <Select.Root>
          <Select.Trigger aria-label="Outside" />
        </Select.Root>
      </SizeProvider>,
    );
    const sizes = [...document.querySelectorAll("[data-slot='select-trigger']")].map((t) =>
      t.getAttribute("data-size"),
    );
    expect(sizes).toEqual(["lg", "sm"]);
  });
});

/* ============================================================
 * Dev warning: a preset value with nothing to label it (GEO-990, George "warning a")
 * ============================================================ */
describe("Select dev warning for a raw preset value", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  function Picker(props: Partial<React.ComponentProps<typeof Select.Root>>) {
    return (
      <Select.Root {...props}>
        <Select.Trigger aria-label="Fruit">
          <Select.Value placeholder="Select..." />
        </Select.Trigger>
      </Select.Root>
    );
  }

  it("warns once, naming the value and the fix, for a defaultValue with no items", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Picker defaultValue="cherry" />);
    rerender(<Picker defaultValue="cherry" disabled />);
    const calls = warn.mock.calls.filter(([m]) => String(m).includes("[Southpaw] Select"));
    expect(calls).toHaveLength(1);
    expect(calls[0]![0]).toContain('"cherry"');
    expect(calls[0]![0]).toContain("items");
  });

  it("warns for a controlled value too", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Picker value="mango" />);
    expect(warn.mock.calls.some(([m]) => String(m).includes('"mango"'))).toBe(true);
  });

  it.each([
    ["items", { defaultValue: "cherry", items: { cherry: "Cherry" } }],
    ["itemToStringLabel", { defaultValue: "cherry", itemToStringLabel: (v: unknown) => String(v) }],
    ["an object value with a label", { defaultValue: { value: "c", label: "Cherry" } }],
    ["no value", {}],
    ["a null value", { value: null }],
  ])("doesn't warn with %s", (_name, props) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Picker {...(props as Partial<React.ComponentProps<typeof Select.Root>>)} />);
    expect(warn.mock.calls.some(([m]) => String(m).includes("[Southpaw] Select"))).toBe(false);
  });

  it("multiple: warns for an array with a raw entry, not for an empty one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(<Picker multiple defaultValue={[]} />);
    expect(warn.mock.calls.some(([m]) => String(m).includes("[Southpaw] Select"))).toBe(false);
    unmount();
    render(<Picker multiple defaultValue={["cherry", "mango"]} />);
    const calls = warn.mock.calls.filter(([m]) => String(m).includes("[Southpaw] Select"));
    expect(calls).toHaveLength(1);
    expect(calls[0]![0]).toContain('"cherry"');
  });

  it("doesn't warn in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Picker defaultValue="cherry" />);
    expect(warn.mock.calls.some(([m]) => String(m).includes("[Southpaw] Select"))).toBe(false);
  });
});

/* GEO-992: 16px with a touch (coarse) pointer, so iOS doesn't zoom on focus. Measured in
   Playwright with a coarse pointer; here, the class that does it is on the element. */
describe("Select text size on touch (GEO-992)", () => {
  const trigger = () => document.querySelector<HTMLElement>("[data-slot='select-trigger']")!;

  it.each(["sm", "md"] as const)(
    "size=%s: the trigger is 14px, 16px with a coarse pointer (the Value inherits it)",
    (size) => {
      renderSelect({ size });
      expect(trigger()).toHaveClass("text-sm", "pointer-coarse:text-base");
      expect(document.querySelector("[data-slot='select-value']")).not.toHaveClass("text-sm");
    },
  );

  it("lg is already 16px", () => {
    renderSelect({ size: "lg" });
    expect(trigger()).toHaveClass("text-base");
    expect(trigger()).not.toHaveClass("pointer-coarse:text-base");
  });
});

/* ============================================================
 * Warning from the Field (GEO-955)
 * ============================================================ */
describe("Select warning (GEO-955)", () => {
  const triggers = () =>
    [...document.querySelectorAll("[data-slot='select-trigger']")].map((t) =>
      t.hasAttribute("data-warning"),
    );

  it("takes the Field.Root's warning, without aria-invalid; its own prop wins", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>A</Field.Label>
          <Select.Root>
            <Select.Trigger />
          </Select.Root>
        </Field.Root>
        <Field.Root warning>
          <Field.Label>B</Field.Label>
          <Select.Root>
            <Select.Trigger warning={false} />
          </Select.Root>
        </Field.Root>
      </>,
    );
    expect(triggers()).toEqual([true, false]);
    expect(document.querySelector("[aria-invalid='true']")).toBeNull();
  });

  it("disabled and read-only clear the border through state variants (they live on Root)", () => {
    render(
      <Field.Root warning>
        <Field.Label>A</Field.Label>
        <Select.Root readOnly>
          <Select.Trigger />
        </Select.Root>
      </Field.Root>,
    );
    const t = document.querySelector<HTMLElement>("[data-slot='select-trigger']")!;
    expect(t.className).toContain("disabled:border-border-control");
    expect(t.className).toContain("data-[readonly]:border-border-default");
    expect(t).toHaveAttribute("data-readonly");
  });
});
