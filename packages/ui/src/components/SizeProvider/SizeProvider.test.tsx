import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { SizeProvider } from "./SizeProvider";
import { Input } from "../Input/Input";
import { Field } from "../Field/Field";
import { Form } from "../Form/Form";
import { Button } from "../Button/Button";

const sizeOf = (label: string) =>
  screen.getByLabelText(label).closest("[data-slot=input-group]")!.getAttribute("data-size");

describe("SizeProvider (GEO-989)", () => {
  it("sets the default size for controls inside it", () => {
    render(
      <SizeProvider size="lg">
        <Input aria-label="Name" />
        <Button>Save</Button>
      </SizeProvider>,
    );
    expect(sizeOf("Name")).toBe("lg");
    expect(screen.getByRole("button", { name: "Save" }).className).toContain(
      "h-[var(--sp-control-height-lg)]",
    );
  });

  it("renders no element of its own", () => {
    const { container } = render(
      <SizeProvider size="sm">
        <span data-testid="child" />
      </SizeProvider>,
    );
    expect(container.firstElementChild).toBe(screen.getByTestId("child"));
  });

  it("the nearest sized container wins: a Form, then a Field, then the control's prop", () => {
    render(
      <SizeProvider size="lg">
        <Input aria-label="Provider" />
        <Form.Root size="sm" errorSummary={false}>
          <Input aria-label="Form" />
          <Field.Root size="md">
            <Field.Label>Field</Field.Label>
            <Input />
          </Field.Root>
          <Input aria-label="Prop" size="lg" />
        </Form.Root>
      </SizeProvider>,
    );
    expect(sizeOf("Provider")).toBe("lg");
    expect(sizeOf("Form")).toBe("sm");
    expect(sizeOf("Field")).toBe("md");
    expect(sizeOf("Prop")).toBe("lg");
  });

  it("an inner SizeProvider overrides an outer one", () => {
    render(
      <SizeProvider size="lg">
        <SizeProvider size="sm">
          <Input aria-label="Inner" />
        </SizeProvider>
      </SizeProvider>,
    );
    expect(sizeOf("Inner")).toBe("sm");
  });

  it("renders on the server", () => {
    const html = renderToString(
      <SizeProvider size="lg">
        <Input aria-label="Name" />
      </SizeProvider>,
    );
    expect(html).toContain('data-size="lg"');
  });

  it('is a client module ("use client"): it provides a context', () => {
    const source = readFileSync(join(__dirname, "SizeProvider.tsx"), "utf8");
    expect(source.startsWith('"use client";')).toBe(true);
  });
});
