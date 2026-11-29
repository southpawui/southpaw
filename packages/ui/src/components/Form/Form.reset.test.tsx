import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, act, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Form } from "./Form";
import { Field } from "../Field/Field";
import { Input } from "../Input/Input";
import { Textarea } from "../Textarea/Textarea";
import { Checkbox } from "../Checkbox/Checkbox";
import { Switch } from "../Switch/Switch";
import { RadioGroup } from "../RadioGroup/RadioGroup";
import { NumberField } from "../NumberField/NumberField";
import { Toggle } from "../Toggle/Toggle";
import { CheckboxGroup } from "../CheckboxGroup/CheckboxGroup";
import { Slider } from "../Slider/Slider";
import { ToggleGroup } from "../ToggleGroup/ToggleGroup";

/*
 * Decision 11 (GEO-935): does every control go back to its default on a native form reset
 * (<button type="reset">, form.reset())? Controls backed by a hidden input can miss it,
 * because React state isn't told. Each control is one test; LOG.md lists the results.
 *
 * Checkbox, Switch, RadioGroup, NumberField, CheckboxGroup, Slider, and Toggle and ToggleGroup
 * (with a name) used to keep their changed value: Base UI (or our wrapper) holds it in React
 * state and has no reset hook. Fixed in GEO-979 (lib/use-form-reset): the
 * Base UI root remounts after the form resets, so it starts again from its default.
 */

function inForm(children: React.ReactNode) {
  return render(
    <Form.Root aria-label="Reset audit" errorSummary={false}>
      {children}
    </Form.Root>,
  );
}

const reset = () =>
  act(() => {
    (screen.getByRole("form") as HTMLFormElement).reset();
  });

describe("native reset restores each control's default", () => {
  it("Input", async () => {
    inForm(
      <Field.Root name="a">
        <Field.Label>A</Field.Label>
        <Input defaultValue="start" />
      </Field.Root>,
    );
    const input = screen.getByRole("textbox", { name: "A" });
    await userEvent.clear(input);
    await userEvent.type(input, "changed");
    reset();
    expect(input).toHaveValue("start");
  });

  it("Textarea", async () => {
    inForm(
      <Field.Root name="t">
        <Field.Label>T</Field.Label>
        <Textarea defaultValue="start" />
      </Field.Root>,
    );
    const box = screen.getByRole("textbox", { name: "T" });
    await userEvent.type(box, " more");
    reset();
    expect(box).toHaveValue("start");
  });

  it("Checkbox", async () => {
    inForm(<Checkbox.Root aria-label="C" name="c" defaultChecked />);
    const box = screen.getByRole("checkbox", { name: "C" });
    await userEvent.click(box);
    expect(box).toHaveAttribute("aria-checked", "false");
    reset();
    // The control remounts just after the reset: query it again
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "C" })).toHaveAttribute("aria-checked", "true"),
    );
  });

  it("Switch", async () => {
    inForm(<Switch.Root aria-label="S" name="s" defaultChecked />);
    const sw = screen.getByRole("switch", { name: "S" });
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "false");
    reset();
    await waitFor(() =>
      expect(screen.getByRole("switch", { name: "S" })).toHaveAttribute("aria-checked", "true"),
    );
  });

  it("RadioGroup", async () => {
    inForm(
      <RadioGroup.Root aria-label="R" name="r" defaultValue="a">
        <RadioGroup.Item value="a" aria-label="A" />
        <RadioGroup.Item value="b" aria-label="B" />
      </RadioGroup.Root>,
    );
    await userEvent.click(screen.getByRole("radio", { name: "B" }));
    expect(screen.getByRole("radio", { name: "A" })).toHaveAttribute("aria-checked", "false");
    reset();
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "A" })).toHaveAttribute("aria-checked", "true"),
    );
  });

  it("NumberField", async () => {
    inForm(
      <NumberField.Root name="n" defaultValue={3}>
        <NumberField.Input aria-label="N" />
      </NumberField.Root>,
    );
    const input = screen.getByRole("textbox", { name: "N" });
    await userEvent.clear(input);
    await userEvent.type(input, "9");
    await userEvent.tab();
    expect(input).toHaveValue("9");
    reset();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "N" })).toHaveValue("3"));
  });

  it("Toggle (with a name)", async () => {
    inForm(<Toggle label="Bold" name="bold" />);
    await userEvent.click(screen.getByRole("button", { name: "Bold" }));
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
    reset();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false"),
    );
  });

  it("CheckboxGroup", async () => {
    inForm(
      <CheckboxGroup.Root aria-label="Fruit" defaultValue={["apple"]}>
        <Checkbox.Root name="fruit" value="apple" aria-label="Apple" />
        <Checkbox.Root name="fruit" value="pear" aria-label="Pear" />
      </CheckboxGroup.Root>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Apple" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Pear" }));
    reset();
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Apple" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
    expect(screen.getByRole("checkbox", { name: "Pear" })).toHaveAttribute("aria-checked", "false");
  });

  it("ToggleGroup (with a name)", async () => {
    inForm(
      <ToggleGroup.Root aria-label="Align" name="align" defaultValue={["left"]}>
        <Toggle value="left" label="Left" />
        <Toggle value="right" label="Right" />
      </ToggleGroup.Root>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Right" }));
    reset();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Left" })).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByRole("button", { name: "Right" })).toHaveAttribute("aria-pressed", "false");
  });

  it("Slider (range)", async () => {
    inForm(<Slider.Root name="price" aria-label="Price" defaultValue={[10, 90]} />);
    const [low, high] = screen.getAllByRole("slider") as HTMLInputElement[];
    // Keyboard only: a pointer press calls setPointerCapture, which jsdom lacks
    act(() => low!.focus());
    fireEvent.keyDown(low!, { key: "ArrowRight" });
    act(() => high!.focus());
    fireEvent.keyDown(high!, { key: "ArrowLeft" });
    expect(low).toHaveValue("11");
    reset();
    await waitFor(() =>
      expect((screen.getAllByRole("slider") as HTMLInputElement[]).map((s) => s.value)).toEqual([
        "10",
        "90",
      ]),
    );
  });
});

describe("React 19 resets the form after a successful action", () => {
  it("an uncontrolled Checkbox goes back to its default (the server-action path)", async () => {
    const action = vi.fn(async () => {});
    render(
      <Form.Root aria-label="Action" action={action}>
        <Checkbox.Root name="agree" aria-label="Agree" />
        <Form.Submit>Send</Form.Submit>
      </Form.Root>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(action).toHaveBeenCalled());
    // React calls requestFormReset after the action: a native reset of the form
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute(
        "aria-checked",
        "false",
      ),
    );
  });

  it("Enter in a NumberField submits, the form resets, and focus stays in the field", async () => {
    const action = vi.fn(async () => {});
    render(
      <Form.Root aria-label="Action" action={action}>
        <NumberField.Root name="seats" defaultValue={3}>
          <NumberField.Input aria-label="Seats" />
        </NumberField.Root>
        <Form.Submit>Save</Form.Submit>
      </Form.Root>,
    );
    const input = screen.getByRole("textbox", { name: "Seats" });
    await userEvent.clear(input);
    await userEvent.type(input, "9{Enter}");
    await waitFor(() => expect(action).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Seats" })).toHaveValue("3"));
    // Remounted, yet a keyboard or screen-reader user hasn't lost their place
    expect(screen.getByRole("textbox", { name: "Seats" })).toHaveFocus();
  });
});
