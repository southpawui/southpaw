import { describe, it, expect } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { vi } from "vitest";
import { CheckboxGroup } from "./CheckboxGroup";
import { Checkbox } from "../Checkbox/Checkbox";
import { Field } from "../Field/Field";

describe("CheckboxGroup", () => {
  it("renders with data-slot", () => {
    render(
      <CheckboxGroup.Root data-testid="group">
        <Checkbox.Root name="a" aria-label="A" />
      </CheckboxGroup.Root>,
    );
    expect(screen.getByTestId("group")).toHaveAttribute("data-slot", "checkbox-group");
  });

  it("applies custom className", () => {
    render(
      <CheckboxGroup.Root data-testid="group" className="test-class">
        <Checkbox.Root name="a" aria-label="A" />
      </CheckboxGroup.Root>,
    );
    expect(screen.getByTestId("group").className).toContain("test-class");
  });

  it("manages defaultValue", () => {
    render(
      <CheckboxGroup.Root defaultValue={["a"]}>
        <Checkbox.Root name="a" aria-label="A" />
        <Checkbox.Root name="b" aria-label="B" />
      </CheckboxGroup.Root>,
    );
    expect(screen.getByRole("checkbox", { name: "A" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("checkbox", { name: "B" })).toHaveAttribute("aria-checked", "false");
  });

  it("passes disabled to children", () => {
    render(
      <CheckboxGroup.Root disabled>
        <Checkbox.Root name="a" aria-label="A" disabled />
      </CheckboxGroup.Root>,
    );
    expect(screen.getByRole("checkbox", { name: "A" })).toHaveAttribute("data-disabled", "");
  });

  it("exposes aria-disabled when disabled directly or via Field (regression)", () => {
    const { rerender } = render(
      <CheckboxGroup.Root data-testid="group" disabled>
        <Checkbox.Root name="a" aria-label="A" />
      </CheckboxGroup.Root>,
    );
    expect(screen.getByTestId("group")).toHaveAttribute("aria-disabled", "true");
    rerender(
      <Field.Root disabled>
        <CheckboxGroup.Root data-testid="group">
          <Checkbox.Root name="a" aria-label="A" />
        </CheckboxGroup.Root>
      </Field.Root>,
    );
    expect(screen.getByTestId("group")).toHaveAttribute("aria-disabled", "true");
  });

  it("has no aria-disabled when enabled, and a consumer render still wins", () => {
    render(
      <CheckboxGroup.Root data-testid="group" render={<section />}>
        <Checkbox.Root name="a" aria-label="A" />
      </CheckboxGroup.Root>,
    );
    const g = screen.getByTestId("group");
    expect(g).not.toHaveAttribute("aria-disabled");
    expect(g.tagName).toBe("SECTION");
  });
});

/* ----- Form reset (GEO-979) ----- */

const resetForm = () =>
  act(() => {
    (screen.getByRole("form") as HTMLFormElement).reset();
  });
const formValues = (name: string) =>
  new FormData(screen.getByRole("form") as HTMLFormElement).getAll(name);
const box = (name: string) => screen.getByRole("checkbox", { name });

describe("CheckboxGroup form reset (GEO-979)", () => {
  function Fruit(props: React.ComponentProps<typeof CheckboxGroup.Root>) {
    return (
      <CheckboxGroup.Root aria-label="Fruit" {...props}>
        <Checkbox.Root name="fruit" value="apple" aria-label="Apple" />
        <Checkbox.Root name="fruit" value="pear" aria-label="Pear" />
      </CheckboxGroup.Root>
    );
  }

  it("uncontrolled: returns to defaultValue, and FormData agrees", async () => {
    render(
      <form aria-label="F">
        <Fruit defaultValue={["apple"]} />
      </form>,
    );
    await userEvent.click(box("Pear"));
    await userEvent.click(box("Apple"));
    expect(formValues("fruit")).toEqual(["pear"]);
    resetForm();
    await waitFor(() => expect(box("Apple")).toHaveAttribute("aria-checked", "true"));
    expect(box("Pear")).toHaveAttribute("aria-checked", "false");
    expect(formValues("fruit")).toEqual(["apple"]);
  });

  it("controlled: keeps the app's value, and FormData matches it again", async () => {
    function Controlled() {
      const [value, setValue] = React.useState<string[]>([]);
      return (
        <form aria-label="F">
          <Fruit value={value} onValueChange={setValue} />
        </form>
      );
    }
    render(<Controlled />);
    await userEvent.click(box("Pear"));
    resetForm();
    await waitFor(() => expect(formValues("fruit")).toEqual(["pear"]));
    expect(box("Pear")).toHaveAttribute("aria-checked", "true");
  });

  it("focus stays on the same checkbox", async () => {
    render(
      <form aria-label="F">
        <Fruit defaultValue={["apple"]} />
      </form>,
    );
    await userEvent.click(box("Pear"));
    expect(box("Pear")).toHaveFocus();
    resetForm();
    await waitFor(() => expect(box("Pear")).toHaveAttribute("aria-checked", "false"));
    expect(box("Pear")).toHaveFocus();
  });

  it("only the group listens for the reset, not each Checkbox inside it", () => {
    // Each listener would remount its own control: the group's remount already covers its
    // Checkboxes, so theirs would be a second, redundant remount.
    const add = vi.spyOn(HTMLFormElement.prototype, "addEventListener");
    const remove = vi.spyOn(HTMLFormElement.prototype, "removeEventListener");
    render(
      <form aria-label="F">
        <Fruit defaultValue={["apple"]} />
      </form>,
    );
    const resets = (spy: typeof add) => spy.mock.calls.filter(([type]) => type === "reset").length;
    expect(resets(add) - resets(remove)).toBe(1);
    add.mockRestore();
    remove.mockRestore();
  });
});

/* ============================================================
 * Warning from the Field (GEO-955)
 * ============================================================ */
describe("CheckboxGroup warning (GEO-955)", () => {
  it("its Checkboxes take the Field.Root's warning; a disabled group shows none", () => {
    const { unmount } = render(
      <Field.Root warning>
        <CheckboxGroup.Root aria-label="Topics">
          <Checkbox.Root value="a" aria-label="A" />
          <Checkbox.Root value="b" aria-label="B" />
        </CheckboxGroup.Root>
      </Field.Root>,
    );
    const warned = () =>
      [...document.querySelectorAll("[data-slot='checkbox']")].map((c) =>
        c.hasAttribute("data-warning"),
      );
    expect(warned()).toEqual([true, true]);
    unmount();
    render(
      <Field.Root warning disabled>
        <CheckboxGroup.Root aria-label="Topics">
          <Checkbox.Root value="a" aria-label="A" />
        </CheckboxGroup.Root>
      </Field.Root>,
    );
    expect(warned()).toEqual([false]);
  });
});
