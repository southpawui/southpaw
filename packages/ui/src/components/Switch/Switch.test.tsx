import * as React from "react";
import { describe, it, expect } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Switch } from "./Switch";
import { expectFunctionClassName, functionClassName } from "../../test-utils/function-class-name";

describe("Switch", () => {
  describe("Root", () => {
    it("renders as a switch", () => {
      render(<Switch.Root aria-label="Toggle" />);
      expect(screen.getByRole("switch")).toBeInTheDocument();
    });

    it("applies data-slot attribute", () => {
      render(<Switch.Root aria-label="Toggle" />);
      expect(screen.getByRole("switch")).toHaveAttribute("data-slot", "switch");
    });

    it("toggles on click", async () => {
      const user = userEvent.setup();
      render(<Switch.Root aria-label="Toggle" />);
      const sw = screen.getByRole("switch");
      expect(sw).toHaveAttribute("aria-checked", "false");
      await user.click(sw);
      expect(sw).toHaveAttribute("aria-checked", "true");
    });

    it("renders checked by default", () => {
      render(<Switch.Root aria-label="Toggle" defaultChecked />);
      expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
    });

    it("renders disabled state", () => {
      render(<Switch.Root aria-label="Toggle" disabled />);
      expect(screen.getByRole("switch")).toHaveAttribute("data-disabled", "");
    });

    it("auto-renders Thumb as children", () => {
      render(<Switch.Root aria-label="Toggle" />);
      const sw = screen.getByRole("switch");
      expect(sw.querySelector("[data-slot='switch-thumb']")).toBeInTheDocument();
    });

    it("applies valid classes when valid and checked", () => {
      render(<Switch.Root aria-label="Toggle" defaultChecked valid />);
      expect(screen.getByRole("switch").className).toContain("success");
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

describe("Switch form reset (GEO-979)", () => {
  it("uncontrolled: returns to defaultChecked, and FormData agrees", async () => {
    render(
      <form aria-label="F">
        <Switch.Root name="alerts" aria-label="Alerts" defaultChecked />
      </form>,
    );
    await userEvent.click(screen.getByRole("switch", { name: "Alerts" }));
    expect(formValue("alerts")).toBeNull();
    resetForm();
    await waitFor(() =>
      expect(screen.getByRole("switch", { name: "Alerts" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
    expect(formValue("alerts")).toBe("on");
  });

  it("controlled: keeps the app's value, and FormData matches it again", async () => {
    function Controlled() {
      const [checked, setChecked] = React.useState(false);
      return (
        <form aria-label="F">
          <Switch.Root
            name="alerts"
            aria-label="Alerts"
            checked={checked}
            onCheckedChange={setChecked}
          />
        </form>
      );
    }
    render(<Controlled />);
    await userEvent.click(screen.getByRole("switch", { name: "Alerts" }));
    expect(formValue("alerts")).toBe("on");
    resetForm();
    await waitFor(() => expect(formValue("alerts")).toBe("on"));
    expect(screen.getByRole("switch", { name: "Alerts" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("Switch form reset keeps focus (GEO-979)", () => {
  it("a focused switch is still focused after the remount", async () => {
    render(
      <form aria-label="F">
        <Switch.Root name="alerts" aria-label="Alerts" defaultChecked />
      </form>,
    );
    await userEvent.click(screen.getByRole("switch", { name: "Alerts" }));
    expect(screen.getByRole("switch", { name: "Alerts" })).toHaveFocus();
    resetForm();
    await waitFor(() =>
      expect(screen.getByRole("switch", { name: "Alerts" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
    expect(screen.getByRole("switch", { name: "Alerts" })).toHaveFocus();
  });
});

describe("Switch function className (GEO-958)", () => {
  it("Thumb: called with its state, result applied next to Southpaw's classes", () => {
    const fn = functionClassName<{ checked: boolean }>();
    render(
      <Switch.Root aria-label="Alerts" defaultChecked>
        <Switch.Thumb className={fn} />
      </Switch.Root>,
    );
    const thumb = screen.getByRole("switch").querySelector("[data-slot=switch-thumb]")!;
    expectFunctionClassName(thumb, fn, { base: "rounded-full", state: { checked: true } });
  });
});
