/* ============================================================
 * ControlSizeContext cascade (GEO-954)
 * Precedence: the control's prop → the nearest sized Form.Root, Field.Root or ButtonGroup → md
 * ============================================================ */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { Input } from "../components/Input/Input";
import { Field } from "../components/Field/Field";
import { Form } from "../components/Form/Form";
import { ButtonGroup } from "../components/ButtonGroup/ButtonGroup";
import { Button } from "../components/Button/Button";

const sizeOf = (label: string) =>
  screen.getByLabelText(label).closest("[data-slot=input-group]")!.getAttribute("data-size");

describe("ControlSizeContext (GEO-954)", () => {
  it('is a client module ("use client" first): it creates a context', () => {
    const source = readFileSync(join(__dirname, "control-size.tsx"), "utf8");
    expect(source.startsWith('"use client";')).toBe(true);
  });

  it("md with no container", () => {
    render(<Input aria-label="A" />);
    expect(sizeOf("A")).toBe("md");
  });

  it("Form.Root size reaches every Input inside", () => {
    render(
      <Form.Root size="lg" errorSummary={false}>
        <Field.Root>
          <Field.Label>A</Field.Label>
          <Input />
        </Field.Root>
        <Input aria-label="B" />
      </Form.Root>,
    );
    expect(sizeOf("A")).toBe("lg");
    expect(sizeOf("B")).toBe("lg");
  });

  it("Field.Root size beats the Form; the prop beats both", () => {
    render(
      <Form.Root size="lg" errorSummary={false}>
        <Field.Root size="sm">
          <Field.Label>Field</Field.Label>
          <Input />
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>Prop</Field.Label>
          <Input size="md" />
        </Field.Root>
        <Field.Root>
          <Field.Label>Inherits</Field.Label>
          <Input />
        </Field.Root>
      </Form.Root>,
    );
    expect(sizeOf("Field")).toBe("sm");
    expect(sizeOf("Prop")).toBe("md");
    expect(sizeOf("Inherits")).toBe("lg");
  });

  it("a Field without a size keeps an outer Field's", () => {
    render(
      <Field.Root size="lg">
        <Field.Root>
          <Field.Label>Inner</Field.Label>
          <Input />
        </Field.Root>
      </Field.Root>,
    );
    expect(sizeOf("Inner")).toBe("lg");
  });

  it("Field.Root size works without a Form", () => {
    render(
      <Field.Root size="sm">
        <Field.Label>A</Field.Label>
        <Input />
      </Field.Root>,
    );
    expect(sizeOf("A")).toBe("sm");
  });

  it("ButtonGroup size reaches an attached Input, like its Buttons", () => {
    render(
      <ButtonGroup.Root size="lg" aria-label="Search">
        <Input aria-label="Query" />
        <Button>Go</Button>
      </ButtonGroup.Root>,
    );
    expect(sizeOf("Query")).toBe("lg");
  });

  it("the prop beats the ButtonGroup", () => {
    render(
      <ButtonGroup.Root size="lg" aria-label="Search">
        <Input size="sm" aria-label="Query" />
      </ButtonGroup.Root>,
    );
    expect(sizeOf("Query")).toBe("sm");
  });

  it("the nearest container wins: a sized ButtonGroup inside a sized Form (precedence a)", () => {
    render(
      <Form.Root size="sm" errorSummary={false}>
        <ButtonGroup.Root size="lg" aria-label="Search">
          <Input aria-label="Query" />
          <Button>Go</Button>
        </ButtonGroup.Root>
        <Input aria-label="Outside" />
      </Form.Root>,
    );
    expect(sizeOf("Query")).toBe("lg");
    expect(sizeOf("Outside")).toBe("sm");
  });

  it("the nearest container wins: a sized Field inside a sized ButtonGroup", () => {
    render(
      <ButtonGroup.Root size="lg" aria-label="Search">
        <Field.Root size="sm">
          <Field.Label>Query</Field.Label>
          <Input />
        </Field.Root>
      </ButtonGroup.Root>,
    );
    expect(sizeOf("Query")).toBe("sm");
  });

  it("an unsized ButtonGroup passes the Form's size on", () => {
    render(
      <Form.Root size="lg" errorSummary={false}>
        <ButtonGroup.Root aria-label="Search">
          <Input aria-label="Query" />
        </ButtonGroup.Root>
      </Form.Root>,
    );
    expect(sizeOf("Query")).toBe("lg");
  });

  it("Field.Root and Form.Root don't put `size` on the DOM, and labels don't change", () => {
    const { container } = render(
      <Form.Root size="lg" errorSummary={false}>
        <Field.Root size="sm">
          <Field.Label>A</Field.Label>
          <Input />
          <Field.Description>Hint</Field.Description>
        </Field.Root>
      </Form.Root>,
    );
    expect(container.querySelector("form")).not.toHaveAttribute("size");
    expect(container.querySelector("[data-slot=field]")).not.toHaveAttribute("size");
    expect(screen.getByText("A").className).not.toMatch(/text-base/);
  });
});
