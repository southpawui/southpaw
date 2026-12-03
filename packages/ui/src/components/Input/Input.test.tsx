import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Input } from "./Input";
import { Field } from "../Field/Field";

describe("Input", () => {
  it("renders a text input by default", () => {
    render(<Input aria-label="Test" />);
    expect(screen.getByRole("textbox", { name: "Test" })).toBeInTheDocument();
  });

  it("applies purpose config for email", () => {
    render(<Input purpose="email" aria-label="Email" />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("autocomplete", "email");
  });

  it("applies purpose config for url", () => {
    render(<Input purpose="url" aria-label="URL" />);
    const input = screen.getByRole("textbox", { name: "URL" });
    expect(input).toHaveAttribute("autocomplete", "url");
  });

  it("renders prepend text addon", () => {
    render(<Input prepend="$" aria-label="Price" />);
    expect(screen.getByText("$")).toBeInTheDocument();
  });

  it("renders append content", () => {
    render(<Input append={<span data-testid="suffix">.com</span>} aria-label="Domain" />);
    expect(screen.getByTestId("suffix")).toBeInTheDocument();
  });

  it("shows checkmark when valid prop is true", () => {
    const { container } = render(<Input valid aria-label="Valid" />);
    const svg = container.querySelector("[data-slot='input-append'] svg");
    expect(svg).toBeInTheDocument();
  });

  it("is disabled when disabled prop is set", () => {
    render(<Input disabled aria-label="Disabled" />);
    expect(screen.getByRole("textbox", { name: "Disabled" })).toBeDisabled();
  });

  it("fires onChange handler", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Input onChange={onChange} aria-label="Test" />);
    await user.type(screen.getByRole("textbox"), "hello");
    expect(onChange).toHaveBeenCalled();
  });

  it("formats URL input by stripping protocol", async () => {
    const user = userEvent.setup();
    render(<Input purpose="url" aria-label="URL" />);
    const input = screen.getByRole("textbox", { name: "URL" });
    await user.type(input, "https://example.com");
    expect(input).toHaveValue("example.com");
  });

  it("allows explicit type to override purpose type", () => {
    render(<Input purpose="email" type="text" aria-label="Override" />);
    expect(screen.getByRole("textbox", { name: "Override" })).toHaveAttribute("type", "text");
  });

  it("has data-slot attribute on wrapper", () => {
    const { container } = render(<Input aria-label="Test" />);
    expect(container.querySelector("[data-slot='input-group']")).toBeInTheDocument();
  });

  it("forwards ref to the input element", () => {
    const ref = vi.fn();
    render(<Input ref={ref} aria-label="Ref" />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLInputElement));
  });
});

describe("Input.Password", () => {
  it("renders as password type by default", () => {
    render(<Input.Password aria-label="Password" />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("toggles visibility when button is clicked", async () => {
    const user = userEvent.setup();
    render(<Input.Password aria-label="Password" />);
    const input = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", { name: /show password/i });

    expect(input).toHaveAttribute("type", "password");
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: /hide password/i }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("has autocomplete new-password by default", () => {
    render(<Input.Password aria-label="Password" />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
  });

  it("accepts autocomplete current-password", () => {
    render(<Input.Password autoComplete="current-password" aria-label="Password" />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
  });
});

describe("Input.Card", () => {
  it("renders card number input by default", () => {
    render(<Input.Card aria-label="Card" />);
    const input = screen.getByRole("textbox", { name: "Card" });
    expect(input).toHaveAttribute("autocomplete", "cc-number");
    expect(input).toHaveAttribute("inputmode", "numeric");
  });

  it("formats card number as user types", async () => {
    const user = userEvent.setup();
    render(<Input.Card aria-label="Card" />);
    const input = screen.getByRole("textbox", { name: "Card" });
    await user.type(input, "4242424242424242");
    expect(input).toHaveValue("4242 4242 4242 4242");
  });

  it("renders expiry field when field='expiry'", () => {
    render(<Input.Card field="expiry" aria-label="Expiry" />);
    const input = screen.getByRole("textbox", { name: "Expiry" });
    expect(input).toHaveAttribute("autocomplete", "cc-exp");
  });

  it("renders CVV field when field='cvv'", () => {
    render(<Input.Card field="cvv" aria-label="CVV" />);
    const input = screen.getByRole("textbox", { name: "CVV" });
    expect(input).toHaveAttribute("autocomplete", "cc-csc");
  });

  it("fires onBrandChange when brand is detected", async () => {
    const user = userEvent.setup();
    const onBrandChange = vi.fn();
    render(<Input.Card onBrandChange={onBrandChange} aria-label="Card" />);
    await user.type(screen.getByRole("textbox"), "4242");
    expect(onBrandChange).toHaveBeenCalledWith("visa", true);
  });

  it("fires onBrandChange with allowed=false for disallowed brand", async () => {
    const user = userEvent.setup();
    const onBrandChange = vi.fn();
    render(<Input.Card allowedBrands={["visa"]} onBrandChange={onBrandChange} aria-label="Card" />);
    await user.type(screen.getByRole("textbox"), "5100");
    const lastCall = onBrandChange.mock.calls[onBrandChange.mock.calls.length - 1];
    expect(lastCall[0]).toBe("mastercard");
    expect(lastCall[1]).toBe(false);
  });

  it("does not clear input when brand is disallowed", async () => {
    const user = userEvent.setup();
    render(<Input.Card allowedBrands={["visa"]} aria-label="Card" />);
    const input = screen.getByRole("textbox", { name: "Card" });
    await user.type(input, "5100");
    expect(input).toHaveValue("5100");
  });
});

describe("Input.Phone", () => {
  it("renders with country code selector", () => {
    render(<Input.Phone aria-label="Phone" />);
    expect(screen.getByLabelText("Phone")).toBeInTheDocument();
    expect(screen.getByText("(+44)")).toBeInTheDocument();
  });

  it("renders as tel input", () => {
    render(<Input.Phone aria-label="Phone" />);
    expect(screen.getByLabelText("Phone")).toHaveAttribute("type", "tel");
  });

  it("shows single code without dropdown when only one country allowed", () => {
    render(<Input.Phone allowedCountries={["GB"]} aria-label="Phone" />);
    expect(screen.getByText("(+44)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Country code")).not.toBeInTheDocument();
  });

  it("fires onPhoneChange with full value and parts", async () => {
    const user = userEvent.setup();
    const onPhoneChange = vi.fn();
    render(<Input.Phone onPhoneChange={onPhoneChange} aria-label="Phone" />);
    await user.type(screen.getByLabelText("Phone"), "7911123456");
    expect(onPhoneChange).toHaveBeenCalled();
    const lastCall = onPhoneChange.mock.calls[onPhoneChange.mock.calls.length - 1];
    expect(lastCall[0]).toContain("+44");
    expect(lastCall[1].code).toBe("+44");
  });

  it("is disabled when disabled prop is set", () => {
    render(<Input.Phone disabled aria-label="Phone" />);
    expect(screen.getByLabelText("Phone")).toBeDisabled();
  });
});

/* ============================================================
 * Sizes (GEO-954)
 * ============================================================ */
describe("Input sizes", () => {
  const group = (el: HTMLElement) => el.closest<HTMLElement>("[data-slot=input-group]")!;

  it("defaults to md: the md control height and text-sm", () => {
    render(<Input aria-label="Name" />);
    const g = group(screen.getByLabelText("Name"));
    expect(g).toHaveAttribute("data-size", "md");
    expect(g.className).toContain("[--sp-input-height:var(--sp-control-height)]");
    expect(g.className).toContain("h-[var(--sp-input-height)]");
    expect(g.className).toContain("text-sm");
  });

  it.each([
    ["sm", "[--sp-input-height:var(--sp-control-height-sm)]", "text-sm"],
    ["lg", "[--sp-input-height:var(--sp-control-height-lg)]", "text-base"],
  ] as const)("size=%s maps to its control-height token and text size", (size, height, text) => {
    render(<Input size={size} aria-label="Name" />);
    const g = group(screen.getByLabelText("Name"));
    expect(g).toHaveAttribute("data-size", size);
    expect(g.className).toContain(height);
    expect(g.className).toContain(text);
  });

  it("the input and addons inherit the group's text size (no text-sm of their own)", () => {
    render(<Input size="lg" prepend="$" aria-label="Price" />);
    expect(screen.getByLabelText("Price").className).not.toMatch(/\btext-sm\b/);
    expect(screen.getByText("$").className).not.toMatch(/\btext-sm\b/);
  });

  it("`size` isn't the native attribute; `htmlSize` is", () => {
    render(<Input size="lg" htmlSize={12} aria-label="Code" />);
    expect(screen.getByLabelText("Code")).toHaveAttribute("size", "12");
    render(<Input size="sm" aria-label="Other" />);
    expect(screen.getByLabelText("Other")).not.toHaveAttribute("size");
  });

  it.each(["sm", "md", "lg"] as const)(
    "Input.Password at %s: the toggle follows the box height",
    (size) => {
      render(<Input.Password size={size} aria-label="Password" />);
      expect(group(screen.getByLabelText("Password"))).toHaveAttribute("data-size", size);
      const toggle = screen.getByRole("button", { name: "Show password" });
      expect(toggle.className).toContain("h-[max(1.5rem,calc(var(--sp-input-height)-8px))]");
      expect(toggle.className).toContain("w-[max(1.5rem,calc(var(--sp-input-height)-8px))]");
    },
  );

  it("Input.Phone: size reaches the group, and the code trigger follows the box height", () => {
    render(<Input.Phone size="lg" aria-label="Phone" />);
    expect(group(screen.getByLabelText("Phone"))).toHaveAttribute("data-size", "lg");
    expect(screen.getByLabelText("Country code").className).toContain(
      "h-[max(1.5rem,calc(var(--sp-input-height)-8px))]",
    );
  });

  it("Input.Phone with one country: the static code follows the box height", () => {
    render(<Input.Phone size="sm" allowedCountries={["GB"]} aria-label="Phone" />);
    expect(screen.getByText("(+44)").className).toContain(
      "h-[max(1.5rem,calc(var(--sp-input-height)-8px))]",
    );
  });

  it.each(["number", "expiry", "cvv"] as const)("Input.Card field=%s takes size", (field) => {
    render(<Input.Card field={field} size="sm" aria-label="Card" />);
    expect(group(screen.getByLabelText("Card"))).toHaveAttribute("data-size", "sm");
  });

  it("the valid check uses the control icon size, not a fixed 16px", () => {
    render(<Input valid size="lg" aria-label="Email" />);
    const check = group(screen.getByLabelText("Email")).querySelector(
      "[data-slot=input-append] svg",
    )!;
    expect(check.getAttribute("class")).not.toMatch(/\bh-4\b/);
    // addonClasses size the svg from --sp-control-icon
    expect(check.parentElement!.className).toContain("[&>svg]:h-[var(--sp-control-icon)]");
  });
});

/* ============================================================
 * Input.Phone in a Field: one id per control (GEO-954)
 * ============================================================ */
describe("Input.Phone in a Field", () => {
  it("the code picker and the number input have different ids; the label names the number", async () => {
    const { Field } = await import("../Field/Field");
    render(
      <Field.Root>
        <Field.Label>Phone</Field.Label>
        <Input.Phone />
        <Field.Description>We only call about your order.</Field.Description>
      </Field.Root>,
    );
    const number = screen.getByRole("textbox", { name: "Phone" });
    const code = screen.getByRole("combobox", { name: "Country code" });
    expect(code.id).toBeTruthy();
    expect(code.id).not.toBe(number.id);
    expect(screen.getByText("Phone").closest("label")).toHaveAttribute("for", number.id);
    // The number keeps the Field's description
    expect(number.getAttribute("aria-describedby")).toBeTruthy();
  });
});

/* ============================================================
 * Input.Phone code picker when disabled (GEO-954 sign-off)
 * ============================================================ */
describe("Input.Phone code picker, disabled", () => {
  it("disabled by a Field.Root: data-disabled, so no hover and a not-allowed cursor", async () => {
    const { Field } = await import("../Field/Field");
    render(
      <Field.Root disabled>
        <Field.Label>Phone</Field.Label>
        <Input.Phone />
      </Field.Root>,
    );
    const code = screen.getByRole("combobox", { name: "Country code" });
    expect(code).toHaveAttribute("data-disabled");
    expect(code.className).toContain("not-data-[disabled]:hover:bg-[var(--sp-state-hover)]");
    expect(code.className).toContain("data-[disabled]:cursor-not-allowed");
    expect(code.className).not.toMatch(/(^|\s)hover:bg-/);
    expect(code.className).not.toContain("pointer-events-none");
  });

  it("disabled by its own prop too", () => {
    render(<Input.Phone disabled aria-label="Phone" />);
    expect(screen.getByRole("combobox", { name: "Country code" })).toHaveAttribute("data-disabled");
  });
});

describe("Input.Phone / Input.Card keep their width with a consumer className (GEO-958)", () => {
  const group = (el: HTMLElement) => el.closest("[data-slot=input-group]")!;

  it("Phone: the className is added, sm:max-w-64 stays", () => {
    render(<Input.Phone aria-label="Phone" className="mb-2" />);
    const box = group(screen.getByRole("textbox", { name: "Phone" }));
    expect(box).toHaveClass("mb-2", "sm:max-w-64");
  });

  it("Card: the className is added, each field's width stays", () => {
    render(
      <>
        <Input.Card aria-label="Card" className="mb-2" />
        <Input.Card field="expiry" aria-label="Expiry" className="mb-2" />
        <Input.Card field="cvv" aria-label="CVV" className="mb-2" />
      </>,
    );
    expect(group(screen.getByRole("textbox", { name: "Card" }))).toHaveClass("mb-2", "sm:max-w-56");
    expect(group(screen.getByRole("textbox", { name: "Expiry" }))).toHaveClass(
      "mb-2",
      "sm:max-w-28",
    );
    expect(group(screen.getByRole("textbox", { name: "CVV" }))).toHaveClass("mb-2", "sm:max-w-20");
  });

  it("a consumer width still wins (tailwind-merge)", () => {
    render(<Input.Phone aria-label="Phone" className="sm:max-w-80" />);
    const box = group(screen.getByRole("textbox", { name: "Phone" }));
    expect(box).toHaveClass("sm:max-w-80");
    expect(box).not.toHaveClass("sm:max-w-64");
  });
});

/* GEO-992: 16px with a touch (coarse) pointer, so iOS doesn't zoom on focus. Measured in
   Playwright with a coarse pointer; here, the class that does it is on the element. */
describe("Input text size on touch (GEO-992)", () => {
  const group = (name: string) =>
    screen.getByRole("textbox", { name }).closest("[data-slot=input-group]")!;

  it("sm and md: 14px, 16px with a coarse pointer", () => {
    render(
      <>
        <Input aria-label="Small" size="sm" />
        <Input aria-label="Medium" />
        <Input.Password aria-label="Password" />
      </>,
    );
    for (const name of ["Small", "Medium"]) {
      expect(group(name)).toHaveClass("text-sm", "pointer-coarse:text-base");
    }
    expect(screen.getByLabelText("Password").closest("[data-slot=input-group]")).toHaveClass(
      "pointer-coarse:text-base",
    );
  });

  it("lg is already 16px", () => {
    render(<Input aria-label="Large" size="lg" />);
    expect(group("Large")).toHaveClass("text-base");
    expect(group("Large")).not.toHaveClass("pointer-coarse:text-base");
  });
});

/* ============================================================
 * Warning from the Field (GEO-955)
 * ============================================================ */
describe("Input warning (GEO-955)", () => {
  const warned = () =>
    [...document.querySelectorAll("[data-slot='input-group']")].map((e) =>
      e.hasAttribute("data-warning"),
    );

  it("takes the Field.Root's warning, without aria-invalid; its own prop wins", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>A</Field.Label>
          <Input />
        </Field.Root>
        <Field.Root warning>
          <Field.Label>B</Field.Label>
          <Input warning={false} />
        </Field.Root>
      </>,
    );
    expect(warned()).toEqual([true, false]);
    expect(document.querySelector("[aria-invalid='true']")).toBeNull();
  });

  it("shows none while disabled or read-only", () => {
    render(
      <Field.Root warning>
        <Field.Label>A</Field.Label>
        <Input readOnly />
      </Field.Root>,
    );
    expect(warned()).toEqual([false]);
  });

  it("outranks valid: amber border, no success border or check", () => {
    render(
      <Field.Root warning>
        <Field.Label>A</Field.Label>
        <Input valid />
      </Field.Root>,
    );
    const g = document.querySelector<HTMLElement>("[data-slot='input-group']")!;
    expect(g.className).toContain("border-warning");
    expect(g.className).not.toContain("border-success");
    expect(g.querySelector("[data-slot='input-append']")).toBeNull();
  });
});
