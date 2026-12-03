import * as React from "react";
import { describe, it, expect } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RadioGroup } from "./RadioGroup";
import { Field } from "../Field/Field";

describe("RadioGroup", () => {
  describe("Root", () => {
    it("renders as a radiogroup", () => {
      render(
        <RadioGroup.Root aria-label="Options">
          <RadioGroup.Item value="a" aria-label="A" />
        </RadioGroup.Root>,
      );
      expect(screen.getByRole("radiogroup")).toBeInTheDocument();
    });

    it("applies data-slot attribute", () => {
      render(
        <RadioGroup.Root aria-label="Options">
          <RadioGroup.Item value="a" aria-label="A" />
        </RadioGroup.Root>,
      );
      expect(screen.getByRole("radiogroup")).toHaveAttribute("data-slot", "radio-group");
    });

    it("renders multiple items", () => {
      render(
        <RadioGroup.Root aria-label="Options" defaultValue="a">
          <RadioGroup.Item value="a" aria-label="A" />
          <RadioGroup.Item value="b" aria-label="B" />
          <RadioGroup.Item value="c" aria-label="C" />
        </RadioGroup.Root>,
      );
      expect(screen.getAllByRole("radio")).toHaveLength(3);
    });

    it("sets default value", () => {
      render(
        <RadioGroup.Root aria-label="Options" defaultValue="b">
          <RadioGroup.Item value="a" aria-label="A" />
          <RadioGroup.Item value="b" aria-label="B" />
        </RadioGroup.Root>,
      );
      const radios = screen.getAllByRole("radio");
      expect(radios[0]).toHaveAttribute("aria-checked", "false");
      expect(radios[1]).toHaveAttribute("aria-checked", "true");
    });

    it("uses density-responsive gap", () => {
      render(
        <RadioGroup.Root aria-label="Options">
          <RadioGroup.Item value="a" aria-label="A" />
        </RadioGroup.Root>,
      );
      expect(screen.getByRole("radiogroup").className).toContain("gap-[var(--sp-control-gap)]");
    });
  });

  describe("Item", () => {
    it("renders as a radio", () => {
      render(
        <RadioGroup.Root aria-label="Options">
          <RadioGroup.Item value="a" aria-label="A" />
        </RadioGroup.Root>,
      );
      expect(screen.getByRole("radio")).toBeInTheDocument();
    });

    it("applies data-slot attribute", () => {
      render(
        <RadioGroup.Root aria-label="Options">
          <RadioGroup.Item value="a" aria-label="A" />
        </RadioGroup.Root>,
      );
      expect(screen.getByRole("radio")).toHaveAttribute("data-slot", "radio-item");
    });

    it("auto-renders Indicator as children", () => {
      render(
        <RadioGroup.Root aria-label="Options" defaultValue="a">
          <RadioGroup.Item value="a" aria-label="A" />
        </RadioGroup.Root>,
      );
      const radio = screen.getByRole("radio");
      expect(radio.querySelector("[data-slot='radio-indicator']")).toBeInTheDocument();
    });

    it("applies valid classes when valid", () => {
      render(
        <RadioGroup.Root aria-label="Options" defaultValue="a">
          <RadioGroup.Item value="a" aria-label="A" valid />
        </RadioGroup.Root>,
      );
      expect(screen.getByRole("radio").className).toContain("success");
    });

    it("renders disabled state", () => {
      render(
        <RadioGroup.Root aria-label="Options">
          <RadioGroup.Item value="a" aria-label="A" disabled />
        </RadioGroup.Root>,
      );
      expect(screen.getByRole("radio")).toHaveAttribute("data-disabled", "");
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

describe("RadioGroup form reset (GEO-979)", () => {
  it("uncontrolled: returns to defaultValue, and FormData agrees", async () => {
    render(
      <form aria-label="F">
        <RadioGroup.Root name="plan" aria-label="Plan" defaultValue="solo">
          <RadioGroup.Item value="solo" aria-label="Solo" />
          <RadioGroup.Item value="duo" aria-label="Duo" />
        </RadioGroup.Root>
      </form>,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Duo" }));
    expect(formValue("plan")).toBe("duo");
    resetForm();
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "Solo" })).toHaveAttribute("aria-checked", "true"),
    );
    expect(screen.getByRole("radio", { name: "Duo" })).toHaveAttribute("aria-checked", "false");
    expect(formValue("plan")).toBe("solo");
  });

  it("controlled: keeps the app's value, and FormData matches it again", async () => {
    function Controlled() {
      const [value, setValue] = React.useState<unknown>("solo");
      return (
        <form aria-label="F">
          <RadioGroup.Root name="plan" aria-label="Plan" value={value} onValueChange={setValue}>
            <RadioGroup.Item value="solo" aria-label="Solo" />
            <RadioGroup.Item value="duo" aria-label="Duo" />
          </RadioGroup.Root>
        </form>
      );
    }
    render(<Controlled />);
    await userEvent.click(screen.getByRole("radio", { name: "Duo" }));
    expect(formValue("plan")).toBe("duo");
    resetForm();
    await waitFor(() => expect(formValue("plan")).toBe("duo"));
    expect(screen.getByRole("radio", { name: "Duo" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("RadioGroup form reset keeps focus (GEO-979)", () => {
  it("focus stays on the same item, not the one the reset checks", async () => {
    render(
      <form aria-label="F">
        <RadioGroup.Root name="plan" aria-label="Plan" defaultValue="solo">
          <RadioGroup.Item value="solo" aria-label="Solo" />
          <RadioGroup.Item value="duo" aria-label="Duo" />
        </RadioGroup.Root>
      </form>,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Duo" }));
    expect(screen.getByRole("radio", { name: "Duo" })).toHaveFocus();
    resetForm();
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "Solo" })).toHaveAttribute("aria-checked", "true"),
    );
    expect(screen.getByRole("radio", { name: "Duo" })).toHaveFocus();
  });
});

/* ============================================================
 * Warning from the Field (GEO-955)
 * ============================================================ */
describe("RadioGroup warning (GEO-955)", () => {
  const warned = () =>
    [...document.querySelectorAll("[data-slot='radio-item']")].map((e) =>
      e.hasAttribute("data-warning"),
    );

  it("takes the Field.Root's warning, without aria-invalid; its own prop wins", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>A</Field.Label>
          <RadioGroup.Root>
            <RadioGroup.Item value="a" />
          </RadioGroup.Root>
        </Field.Root>
        <Field.Root warning>
          <Field.Label>B</Field.Label>
          <RadioGroup.Root>
            <RadioGroup.Item value="a" warning={false} />
          </RadioGroup.Root>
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
        <RadioGroup.Root>
          <RadioGroup.Item value="a" disabled />
        </RadioGroup.Root>
      </Field.Root>,
    );
    expect(warned()).toEqual([false]);
  });
});
