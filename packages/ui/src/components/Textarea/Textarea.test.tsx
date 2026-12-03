import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Textarea } from "./Textarea";
import { Field } from "../Field/Field";

describe("Textarea", () => {
  it("renders a textarea element", () => {
    render(<Textarea aria-label="Message" />);
    expect(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument();
  });

  it("has data-slot attributes on wrapper and textarea", () => {
    const { container } = render(<Textarea aria-label="Test" />);
    expect(container.querySelector("[data-slot='textarea-group']")).toBeInTheDocument();
    expect(container.querySelector("[data-slot='textarea']")).toBeInTheDocument();
  });

  it("renders with placeholder", () => {
    render(<Textarea placeholder="Write something..." aria-label="Message" />);
    expect(screen.getByPlaceholderText("Write something...")).toBeInTheDocument();
  });

  it("fires onChange handler", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Textarea onChange={onChange} aria-label="Message" />);
    await user.type(screen.getByRole("textbox"), "hello");
    expect(onChange).toHaveBeenCalled();
  });

  it("defaults to 3 rows when not autosize", () => {
    render(<Textarea aria-label="Message" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("rows", "3");
  });

  it("defaults to 3 rows when autosize", () => {
    render(<Textarea autosize aria-label="Message" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("rows", "3");
  });

  it("respects explicit rows prop", () => {
    render(<Textarea rows={5} aria-label="Message" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("rows", "5");
  });

  it("applies field-sizing:content class when autosize", () => {
    render(<Textarea autosize aria-label="Message" />);
    expect(screen.getByRole("textbox").className).toContain("[field-sizing:content]");
  });

  it("applies resize-y on wrapper by default", () => {
    const { container } = render(<Textarea aria-label="Message" />);
    expect(container.querySelector("[data-slot='textarea-group']")!.className).toContain(
      "resize-y",
    );
  });

  it("applies correct resize class on wrapper for each option", () => {
    const { container: c1, unmount: u1 } = render(<Textarea resize="none" aria-label="None" />);
    expect(c1.querySelector("[data-slot='textarea-group']")!.className).not.toMatch(/resize-[xyb]/);
    u1();

    const { container: c2, unmount: u2 } = render(<Textarea resize="horizontal" aria-label="H" />);
    expect(c2.querySelector("[data-slot='textarea-group']")!.className).toContain("resize-x");
    u2();

    const { container: c3, unmount: u3 } = render(<Textarea resize="both" aria-label="B" />);
    expect(c3.querySelector("[data-slot='textarea-group']")!.className).toMatch(/\bresize\b/);
    u3();
  });

  it("textarea itself is always resize-none", () => {
    render(<Textarea resize="both" aria-label="Message" />);
    expect(screen.getByRole("textbox").className).toContain("resize-none");
  });

  it("shows checkmark when valid prop is true", () => {
    const { container } = render(<Textarea valid aria-label="Valid" />);
    expect(container.querySelector("[data-slot='textarea-valid']")).toBeInTheDocument();
  });

  it("does not show checkmark when valid is not set", () => {
    const { container } = render(<Textarea aria-label="Normal" />);
    expect(container.querySelector("[data-slot='textarea-valid']")).not.toBeInTheDocument();
  });

  it("applies success border when valid", () => {
    const { container } = render(<Textarea valid aria-label="Valid" />);
    expect(container.querySelector("[data-slot='textarea-group']")!.className).toContain(
      "border-success",
    );
  });

  it("is disabled when disabled prop is set", () => {
    render(<Textarea disabled aria-label="Disabled" />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("is read-only when readOnly prop is set", () => {
    render(<Textarea readOnly aria-label="ReadOnly" defaultValue="fixed" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("readonly");
  });

  it("forwards ref to the textarea element", () => {
    const ref = vi.fn();
    render(<Textarea ref={ref} aria-label="Ref" />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLTextAreaElement));
  });

  it("passes maxLength to the native textarea", () => {
    render(<Textarea maxLength={200} aria-label="Limited" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("maxlength", "200");
  });

  it("wrapper has no resize class when autosize is true", () => {
    const { container } = render(<Textarea autosize aria-label="Auto" />);
    const wrapper = container.querySelector("[data-slot='textarea-group']")!;
    expect(wrapper.className).not.toMatch(/resize-[xy]/);
    expect(wrapper.className).not.toMatch(/\bresize\b(?!-none)/);
  });

  it("padding matches Input's: px-3, and py from the size token (GEO-991, was density selectors)", () => {
    render(<Textarea aria-label="Message" />);
    const textarea = screen.getByRole("textbox");
    expect(textarea.className).toContain("px-3");
    expect(textarea.className).toContain("py-[calc((var(--sp-textarea-height)_-_4px_-_1lh)/2)]");
    expect(textarea.className).not.toContain("[[data-density=compact]_&]");
  });
});

/* ============================================================
 * Sizes (GEO-991)
 * ============================================================ */
describe("Textarea sizes", () => {
  const group = () => document.querySelector<HTMLElement>("[data-slot='textarea-group']")!;

  it.each([
    ["sm", "[--sp-textarea-height:var(--sp-control-height-sm)]", "text-sm"],
    ["md", "[--sp-textarea-height:var(--sp-control-height)]", "text-sm"],
    ["lg", "[--sp-textarea-height:var(--sp-control-height-lg)]", "text-base"],
  ] as const)("size=%s: the token and Input's text size", (size, height, text) => {
    render(<Textarea aria-label="Message" size={size} />);
    expect(group()).toHaveAttribute("data-size", size);
    expect(group().className).toContain(height);
    expect(group().className).toContain(text);
    expect(screen.getByRole("textbox").className).not.toMatch(/\btext-sm\b/);
  });

  it("is never shorter than an Input of the same size", () => {
    render(<Textarea aria-label="Message" rows={1} />);
    expect(screen.getByRole("textbox").className).toContain(
      "min-h-[calc(var(--sp-textarea-height)_-_4px)]",
    );
  });

  it("valid: the check uses the control icon size, centred on the first line, with room for it", () => {
    render(<Textarea aria-label="Message" valid size="lg" />);
    const check = document.querySelector<HTMLElement>("[data-slot='textarea-valid']")!;
    expect(check.className).toContain("[&>svg]:size-[var(--sp-control-icon)]");
    expect(check.className).toContain("h-[calc(var(--sp-textarea-height)_-_4px)]");
    expect(check.className).toContain("end-2.5");
    expect(screen.getByRole("textbox").className).toContain(
      "pe-[calc(var(--sp-control-icon)_+_1rem)]",
    );
  });
});

describe("Textarea size cascade (GEO-989)", () => {
  it("takes a Form's and a Field's size; its own prop wins", async () => {
    const { Form } = await import("../Form/Form");
    const { Field } = await import("../Field/Field");
    render(
      <Form.Root size="lg" errorSummary={false}>
        <Textarea aria-label="Form" />
        <Field.Root size="sm">
          <Field.Label>Field</Field.Label>
          <Textarea />
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>Prop</Field.Label>
          <Textarea size="md" />
        </Field.Root>
      </Form.Root>,
    );
    const sizes = [...document.querySelectorAll("[data-slot='textarea-group']")].map((g) =>
      g.getAttribute("data-size"),
    );
    expect(sizes).toEqual(["lg", "sm", "md"]);
  });

  it("takes a SizeProvider's size", async () => {
    const { SizeProvider } = await import("../SizeProvider/SizeProvider");
    render(
      <SizeProvider size="sm">
        <Textarea aria-label="Message" />
      </SizeProvider>,
    );
    expect(document.querySelector("[data-slot='textarea-group']")).toHaveAttribute(
      "data-size",
      "sm",
    );
  });
});

/* GEO-992: 16px with a touch (coarse) pointer, so iOS doesn't zoom on focus. Measured in
   Playwright with a coarse pointer; here, the class that does it is on the element. */
describe("Textarea text size on touch (GEO-992)", () => {
  it("14px, 16px with a coarse pointer (on the group, which the textarea inherits; GEO-991)", () => {
    const { container } = render(<Textarea aria-label="Message" />);
    expect(container.querySelector("[data-slot='textarea-group']")).toHaveClass(
      "text-sm",
      "pointer-coarse:text-base",
    );
  });

  it("lg is already 16px", () => {
    const { container } = render(<Textarea aria-label="Message" size="lg" />);
    expect(container.querySelector("[data-slot='textarea-group']")).toHaveClass("text-base");
  });
});

/* ============================================================
 * Warning from the Field (GEO-955)
 * ============================================================ */
describe("Textarea warning (GEO-955)", () => {
  const warned = () =>
    [...document.querySelectorAll("[data-slot='textarea-group']")].map((e) =>
      e.hasAttribute("data-warning"),
    );

  it("takes the Field.Root's warning, without aria-invalid; its own prop wins", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>A</Field.Label>
          <Textarea />
        </Field.Root>
        <Field.Root warning>
          <Field.Label>B</Field.Label>
          <Textarea warning={false} />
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
        <Textarea disabled />
      </Field.Root>,
    );
    expect(warned()).toEqual([false]);
  });

  it("outranks valid: no success border or check", () => {
    render(
      <Field.Root warning>
        <Field.Label>A</Field.Label>
        <Textarea valid />
      </Field.Root>,
    );
    const g = document.querySelector<HTMLElement>("[data-slot='textarea-group']")!;
    expect(g.className).toContain("!border-warning");
    expect(g.className).not.toContain("!border-success");
    expect(document.querySelector("[data-slot='textarea-valid']")).toBeNull();
  });
});
