import * as React from "react";
import { describe, it, expect } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox } from "./Checkbox";
import { Field } from "../Field/Field";

describe("Checkbox", () => {
  describe("Root", () => {
    it("renders as a checkbox", () => {
      render(<Checkbox.Root aria-label="Accept" />);
      expect(screen.getByRole("checkbox")).toBeInTheDocument();
    });

    it("toggles checked state on click", async () => {
      const user = userEvent.setup();
      render(<Checkbox.Root aria-label="Accept" />);
      const checkbox = screen.getByRole("checkbox");
      expect(checkbox).not.toBeChecked();
      await user.click(checkbox);
      expect(checkbox).toBeChecked();
    });

    it("renders checked by default with defaultChecked", () => {
      render(<Checkbox.Root aria-label="Accept" defaultChecked />);
      expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("renders indeterminate state", () => {
      render(<Checkbox.Root aria-label="Select all" indeterminate />);
      const checkbox = screen.getByRole("checkbox");
      expect(checkbox).toHaveAttribute("aria-checked", "mixed");
    });

    it("renders disabled state", () => {
      render(<Checkbox.Root aria-label="Locked" disabled />);
      expect(screen.getByRole("checkbox")).toHaveAttribute("data-disabled", "");
    });

    it("applies data-slot attribute", () => {
      render(<Checkbox.Root aria-label="Test" />);
      expect(screen.getByRole("checkbox")).toHaveAttribute("data-slot", "checkbox");
    });

    it("auto-renders Indicator as children", () => {
      render(<Checkbox.Root aria-label="Check" defaultChecked />);
      const checkbox = screen.getByRole("checkbox");
      expect(checkbox.querySelector("[data-slot='checkbox-indicator']")).toBeInTheDocument();
    });

    it("applies valid classes when valid and checked", () => {
      render(<Checkbox.Root aria-label="Valid" defaultChecked valid />);
      const checkbox = screen.getByRole("checkbox");
      expect(checkbox.className).toContain("success");
    });
  });

  describe("Indicator", () => {
    it("renders with data-slot", () => {
      render(<Checkbox.Root aria-label="Check" defaultChecked />);
      const indicator = screen
        .getByRole("checkbox")
        .querySelector("[data-slot='checkbox-indicator']");
      expect(indicator).toBeInTheDocument();
    });
  });
});

/* ----- Form reset (GEO-979) ----- */

const resetForm = () =>
  act(() => {
    (screen.getByRole("form") as HTMLFormElement).reset();
  });
const formValue = (name: string) =>
  new FormData(screen.getByRole("form") as HTMLFormElement).get(name);

describe("Checkbox form reset (GEO-979)", () => {
  it("uncontrolled: returns to defaultChecked, and FormData agrees", async () => {
    render(
      <form aria-label="F">
        <Checkbox.Root name="agree" aria-label="Agree" />
      </form>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    expect(formValue("agree")).toBe("on");
    resetForm();
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute(
        "aria-checked",
        "false",
      ),
    );
    expect(formValue("agree")).toBeNull();
  });

  it("controlled: keeps the app's value, and FormData matches it again", async () => {
    // mui/base-ui#6206: the hidden input's default is fixed at mount, so a value the app
    // set later was lost from FormData on reset while the box still showed it
    function Controlled() {
      const [checked, setChecked] = React.useState(false);
      return (
        <form aria-label="F">
          <Checkbox.Root
            name="agree"
            aria-label="Agree"
            checked={checked}
            onCheckedChange={setChecked}
          />
        </form>
      );
    }
    render(<Controlled />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    expect(formValue("agree")).toBe("on");
    resetForm();
    await waitFor(() => expect(formValue("agree")).toBe("on"));
    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute("aria-checked", "true");
  });

  it("a cancelled reset changes nothing", async () => {
    render(
      <form aria-label="F" onReset={(e) => e.preventDefault()}>
        <Checkbox.Root name="agree" aria-label="Agree" />
      </form>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    resetForm();
    await act(async () => new Promise((r) => setTimeout(r, 10)));
    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("Checkbox form reset keeps focus (GEO-979)", () => {
  it("a focused checkbox is still focused after the remount", async () => {
    render(
      <form aria-label="F">
        <Checkbox.Root name="agree" aria-label="Agree" />
      </form>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveFocus();
    resetForm();
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute(
        "aria-checked",
        "false",
      ),
    );
    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveFocus();
  });

  it("doesn't take focus when it wasn't focused", async () => {
    render(
      <form aria-label="F">
        <Checkbox.Root name="agree" aria-label="Agree" />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute(
        "aria-checked",
        "false",
      ),
    );
    expect(screen.getByRole("button", { name: "Reset" })).toHaveFocus();
  });
});

describe("Checkbox form reset with the form prop (GEO-979)", () => {
  it("outside its form, tied to it by `form`: still returns to its default", async () => {
    render(
      <>
        <form aria-label="F" id="prefs" />
        <Checkbox.Root form="prefs" name="agree" aria-label="Agree" defaultChecked />
      </>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    resetForm();
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
    expect(formValue("agree")).toBe("on");
  });
});

/* ============================================================
 * Warning from the Field (GEO-955)
 * ============================================================ */
describe("Checkbox warning (GEO-955)", () => {
  const warned = () =>
    [...document.querySelectorAll("[data-slot='checkbox']")].map((e) =>
      e.hasAttribute("data-warning"),
    );

  it("takes the Field.Root's warning, without aria-invalid; its own prop wins", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>A</Field.Label>
          <Checkbox.Root />
        </Field.Root>
        <Field.Root warning>
          <Field.Label>B</Field.Label>
          <Checkbox.Root warning={false} />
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
        <Checkbox.Root disabled />
      </Field.Root>,
    );
    expect(warned()).toEqual([false]);
  });

  it("outranks valid, and the fill stays accent (border only)", () => {
    render(
      <Field.Root warning>
        <Field.Label>A</Field.Label>
        <Checkbox.Root valid defaultChecked />
      </Field.Root>,
    );
    const c = document.querySelector<HTMLElement>("[data-slot='checkbox']")!;
    expect(c.className).toContain("!border-warning");
    expect(c.className).not.toContain("!bg-success");
    expect(c.className).not.toContain("!bg-warning");
  });
});
