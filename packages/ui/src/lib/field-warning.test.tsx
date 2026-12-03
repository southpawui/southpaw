/* ============================================================
 * Field warning (GEO-955): Field.Root `warning` → every control, Field.Warning message
 * ============================================================ */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { Field } from "../components/Field/Field";
import { Input } from "../components/Input/Input";
import { Textarea } from "../components/Textarea/Textarea";
import { Select } from "../components/Select/Select";
import { NumberField } from "../components/NumberField/NumberField";
import { OTPField } from "../components/OTPField/OTPField";
import { Combobox } from "../components/Combobox/Combobox";
import { Autocomplete } from "../components/Autocomplete/Autocomplete";
import { Checkbox } from "../components/Checkbox/Checkbox";
import { CheckboxGroup } from "../components/CheckboxGroup/CheckboxGroup";
import { RadioGroup } from "../components/RadioGroup/RadioGroup";

const warned = (slot: string) =>
  [...document.querySelectorAll(`[data-slot='${slot}']`)].map((el) =>
    el.hasAttribute("data-warning"),
  );

describe("Field warning reaches every control (GEO-955)", () => {
  it.each([
    ["Input", () => <Input />, "input-group"],
    ["Input.Password", () => <Input.Password />, "input-group"],
    ["Textarea", () => <Textarea />, "textarea-group"],
    [
      "Select",
      () => (
        <Select.Root>
          <Select.Trigger />
        </Select.Root>
      ),
      "select-trigger",
    ],
    [
      "NumberField",
      () => (
        <NumberField.Root>
          <NumberField.Group />
        </NumberField.Root>
      ),
      "number-field-group",
    ],
    ["OTPField", () => <OTPField.Root length={4} />, "otp-field"],
    ["Checkbox", () => <Checkbox.Root />, "checkbox"],
    [
      "RadioGroup",
      () => (
        <RadioGroup.Root>
          <RadioGroup.Item value="a" />
        </RadioGroup.Root>
      ),
      "radio-item",
    ],
  ] as const)("%s: data-warning from Field.Root warning", (_name, control, slot) => {
    render(
      <Field.Root warning>
        <Field.Label>X</Field.Label>
        {control()}
      </Field.Root>,
    );
    expect(warned(slot)).toContain(true);
  });

  it("CheckboxGroup: its Checkboxes take the Field's warning", () => {
    render(
      <Field.Root warning>
        <CheckboxGroup.Root aria-label="Topics">
          <Checkbox.Root value="a" aria-label="A" />
          <Checkbox.Root value="b" aria-label="B" />
        </CheckboxGroup.Root>
      </Field.Root>,
    );
    expect(warned("checkbox")).toEqual([true, true]);
  });

  it("Combobox: a Field inside the Root (the Input reports it)", () => {
    render(
      <Combobox.Root items={["a"]}>
        <Field.Root warning>
          <Field.Label>X</Field.Label>
          <Combobox.Input />
        </Field.Root>
      </Combobox.Root>,
    );
    expect(document.querySelector("[data-slot='combobox-control']")).toHaveAttribute(
      "data-warning",
    );
  });

  it("Autocomplete: a Field inside the Root (the Input reports it)", () => {
    render(
      <Autocomplete.Root items={["a"]}>
        <Field.Root warning>
          <Field.Label>X</Field.Label>
          <Autocomplete.Input />
        </Field.Root>
      </Autocomplete.Root>,
    );
    expect(document.querySelector("[data-slot='autocomplete-control']")).toHaveAttribute(
      "data-warning",
    );
  });

  it("a control's own warning wins over the Field's, both ways", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>A</Field.Label>
          <Input warning={false} />
        </Field.Root>
        <Field.Root>
          <Field.Label>B</Field.Label>
          <Input warning />
        </Field.Root>
      </>,
    );
    expect(warned("input-group")).toEqual([false, true]);
  });

  it("disabled and read-only show no warning (a disabled Field, or the control's own)", () => {
    render(
      <>
        <Field.Root warning disabled>
          <Field.Label>A</Field.Label>
          <Input />
        </Field.Root>
        <Field.Root warning>
          <Field.Label>B</Field.Label>
          <Input readOnly />
        </Field.Root>
        <Field.Root warning>
          <Field.Label>C</Field.Label>
          <Textarea disabled />
        </Field.Root>
      </>,
    );
    expect(warned("input-group")).toEqual([false, false]);
    expect(warned("textarea-group")).toEqual([false]);
  });

  it("warning outranks valid: no success border or check", () => {
    render(
      <Field.Root warning>
        <Field.Label>Email</Field.Label>
        <Input valid />
      </Field.Root>,
    );
    const group = document.querySelector<HTMLElement>("[data-slot='input-group']")!;
    expect(group.className).toContain("border-warning");
    expect(group.className).not.toContain("border-success");
    expect(group.querySelector("[data-slot='input-append']")).toBeNull();
  });

  it("invalid outranks it on the border (the danger variant), and it never sets aria-invalid", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>Warned</Field.Label>
          <Input />
        </Field.Root>
        <Field.Root warning invalid>
          <Field.Label>Both</Field.Label>
          <Input />
        </Field.Root>
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Warned" })).not.toHaveAttribute("aria-invalid");
    const both = screen.getByRole("textbox", { name: "Both" });
    expect(both).toHaveAttribute("aria-invalid", "true");
    const group = both.closest<HTMLElement>("[data-slot='input-group']")!;
    // The has-[] danger variant is more specific than the plain warning class
    expect(group.className).toContain("has-[[data-invalid]]:border-danger");
    expect(group.className).toContain("border-warning");
  });

  it('is a client module ("use client"): it creates a context', () => {
    const source = readFileSync(join(__dirname, "field-warning.ts"), "utf8");
    expect(source.startsWith('"use client";')).toBe(true);
  });
});
