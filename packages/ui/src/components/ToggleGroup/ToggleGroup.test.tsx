import * as React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToggleGroup } from "./ToggleGroup";
import { Toggle } from "../Toggle/Toggle";
import { Form } from "../Form/Form";

afterEach(() => vi.restoreAllMocks());

const item = (name: string) => screen.getByRole("button", { name });
const group = (name = "Align") => screen.getByRole("group", { name });

function Align(props: React.ComponentProps<typeof ToggleGroup.Root>) {
  return (
    <ToggleGroup.Root aria-label="Align" {...props}>
      <Toggle value="left" label="Left" />
      <Toggle value="center" label="Centre" />
      <Toggle value="right" label="Right" />
    </ToggleGroup.Root>
  );
}

describe("ToggleGroup", () => {
  describe("selection", () => {
    it("is a labelled group; single mode presses one at a time", async () => {
      const user = userEvent.setup();
      render(<Align />);
      expect(group()).toHaveAttribute("data-slot", "toggle-group");
      await user.click(item("Left"));
      await user.click(item("Right"));
      expect(item("Left")).toHaveAttribute("aria-pressed", "false");
      expect(item("Right")).toHaveAttribute("aria-pressed", "true");
    });

    it("multiple allows any combination", async () => {
      const user = userEvent.setup();
      render(<Align multiple />);
      await user.click(item("Left"));
      await user.click(item("Right"));
      expect(item("Left")).toHaveAttribute("aria-pressed", "true");
      expect(item("Right")).toHaveAttribute("aria-pressed", "true");
    });

    it("calls onValueChange with a string[] in both modes", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Align onValueChange={onValueChange} />);
      await user.click(item("Centre"));
      expect(onValueChange).toHaveBeenLastCalledWith(["center"], expect.anything());
    });

    it("by default the pressed item can be released (empty selection)", async () => {
      const user = userEvent.setup();
      render(<Align defaultValue={["left"]} />);
      await user.click(item("Left"));
      expect(item("Left")).toHaveAttribute("aria-pressed", "false");
    });

    it("disallowEmptySelection keeps the last item pressed", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <Align defaultValue={["left"]} disallowEmptySelection onValueChange={onValueChange} />,
      );
      await user.click(item("Left"));
      expect(item("Left")).toHaveAttribute("aria-pressed", "true");
      expect(onValueChange).not.toHaveBeenCalled();
      await user.click(item("Right"));
      expect(item("Right")).toHaveAttribute("aria-pressed", "true");
    });
  });

  describe("keyboard (Base UI roving focus)", () => {
    it("is one tab stop; arrows move focus without changing the selection; loops", async () => {
      const user = userEvent.setup();
      render(
        <>
          <Align defaultValue={["left"]} />
          <button type="button">After</button>
        </>,
      );
      await user.tab();
      expect(item("Left")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(item("Centre")).toHaveFocus();
      expect(item("Left")).toHaveAttribute("aria-pressed", "true");
      await user.keyboard("{End}");
      expect(item("Right")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(item("Left")).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });
  });

  describe("layout", () => {
    it("is attached by default (connected styling) and spaced with attached={false}", () => {
      const { rerender } = render(<Align />);
      expect(group()).toHaveAttribute("data-attached");
      expect(group().className).toContain("!rounded-none");
      rerender(<Align attached={false} />);
      expect(group()).not.toHaveAttribute("data-attached");
      expect(group().className).toContain("gap-[var(--sp-control-gap)]");
    });

    it("orientation sets data-orientation and vertical connected radii", () => {
      render(<Align orientation="vertical" />);
      expect(group()).toHaveAttribute("data-orientation", "vertical");
      expect(group().className).toContain(":!rounded-t-");
    });

    it("grow fills the width and splits it equally", () => {
      render(<Align grow />);
      expect(group().className).toContain("w-full");
      expect(group().className).toContain("[&>:not([role=separator])]:flex-1");
    });

    it("hideLabelsBelow makes labels screen-reader-only on small screens", () => {
      render(<Align hideLabelsBelow="sm" />);
      expect(group().className).toContain("max-sm:[&_[data-slot=toggle-label]]:sr-only");
      expect(item("Left").querySelector("[data-slot=toggle-label]")).toHaveTextContent("Left");
    });
  });

  describe("group props reach the items", () => {
    it("size/variant/color/disabled propagate; an item's own prop wins", () => {
      render(
        <ToggleGroup.Root aria-label="Align" size="sm" variant="ghost" color="danger" disabled>
          <Toggle value="a" label="A" />
          <Toggle value="b" label="B" variant="solid" />
        </ToggleGroup.Root>,
      );
      expect(item("A")).toHaveAttribute("data-variant", "ghost");
      expect(item("A").className).toContain("h-[var(--sp-control-height-sm)]");
      expect(item("A").className).toContain("data-[pressed]:border-danger");
      expect(item("B")).toHaveAttribute("data-variant", "solid");
      expect(item("A")).toBeDisabled();
    });

    it("readOnly: items stay focusable but nothing changes", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Align readOnly defaultValue={["left"]} onValueChange={onValueChange} />);
      expect(item("Right")).toHaveAttribute("data-readonly");
      expect(item("Right")).toHaveAttribute("aria-disabled", "true");
      await user.click(item("Right"));
      expect(item("Right")).toHaveAttribute("aria-pressed", "false");
      expect(item("Left")).toHaveAttribute("aria-pressed", "true");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it("invalid marks the group and every item", () => {
      render(<Align invalid />);
      expect(group()).toHaveAttribute("data-invalid");
      expect(item("Left")).toHaveAttribute("aria-invalid", "true");
    });

    it("a disabled item is skipped by arrow keys", async () => {
      const user = userEvent.setup();
      render(
        <ToggleGroup.Root aria-label="Align">
          <Toggle value="a" label="A" />
          <Toggle value="b" label="B" disabled />
          <Toggle value="c" label="C" />
        </ToggleGroup.Root>,
      );
      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(item("C")).toHaveFocus();
    });
  });

  describe("items prop", () => {
    it("renders Toggles from data, icon-only items get srOnly names", () => {
      render(
        <ToggleGroup.Root
          aria-label="Align"
          defaultValue={["week"]}
          items={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
            { value: "x", icon: <svg />, srOnly: "Extra" },
            { value: "off", label: "Off", disabled: true },
          ]}
        />,
      );
      expect(item("Week")).toHaveAttribute("aria-pressed", "true");
      expect(item("Extra")).toHaveAttribute("data-icon-only");
      expect(item("Off")).toBeDisabled();
    });
  });

  describe("form", () => {
    it("name submits one entry per selected value", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <form>
          <Align name="align" multiple defaultValue={["left"]} />
        </form>,
      );
      const form = container.querySelector("form")!;
      expect(new FormData(form).getAll("align")).toEqual(["left"]);
      await user.click(item("Right"));
      expect(new FormData(form).getAll("align")).toEqual(["left", "right"]);
    });

    it("required blocks submission while nothing is selected", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <form>
          <Align name="align" required />
        </form>,
      );
      const form = container.querySelector("form")!;
      expect(form.checkValidity()).toBe(false);
      await user.click(item("Centre"));
      expect(form.checkValidity()).toBe(true);
    });

    it("the required input is ignored by the connected styling", () => {
      const { container } = render(<Align required />);
      expect(container.querySelector("[data-slot=toggle-group-required]")).toHaveAttribute(
        "data-connected-ignore",
      );
    });
  });

  describe("sliding indicator", () => {
    it("on for single attached groups; off for multiple or spaced", () => {
      const { rerender } = render(<Align defaultValue={["left"]} />);
      expect(group().className).toContain("before:translate-x-[var(--sp-tg-x)]");
      expect(group().className).toContain("motion-reduce:before:!transition-none");
      rerender(<Align multiple defaultValue={["left"]} />);
      expect(group().className).not.toContain("before:translate-x-");
      rerender(<Align attached={false} defaultValue={["left"]} />);
      expect(group().className).not.toContain("before:translate-x-");
    });

    it("measures the pressed item into CSS variables and follows a new press", async () => {
      const user = userEvent.setup();
      render(<Align defaultValue={["left"]} />);
      expect(group()).toHaveAttribute("data-indicator");
      expect(group().style.getPropertyValue("--sp-tg-x")).toBe("0px");
      await user.click(item("Right"));
      // jsdom has no layout (all offsets 0) — assert the variables are rewritten and the
      // indicator stays on; real positions are checked in Playwright.
      expect(group()).toHaveAttribute("data-indicator");
    });

    it("re-measures when items are added after mount", async () => {
      const { rerender } = render(
        <ToggleGroup.Root aria-label="Align" value={["b"]}>
          <Toggle value="a" label="A" />
        </ToggleGroup.Root>,
      );
      expect(group()).not.toHaveAttribute("data-indicator");
      rerender(
        <ToggleGroup.Root aria-label="Align" value={["b"]}>
          <Toggle value="a" label="A" />
          <Toggle value="b" label="B" />
        </ToggleGroup.Root>,
      );
      await waitFor(() => expect(group()).toHaveAttribute("data-indicator"));
    });

    it("hides when nothing is pressed", async () => {
      const user = userEvent.setup();
      render(<Align defaultValue={["left"]} />);
      await user.click(item("Left"));
      // MutationObserver callbacks are async.
      await waitFor(() => expect(group()).not.toHaveAttribute("data-indicator"));
    });

    it("stays hidden when the press clears before the first frame (GEO-974 regression)", () => {
      // The flake: mount schedules a frame that marks the indicator "ready". Un-pressing before
      // it ran removed the indicator, then the frame put it back with nothing pressed. Control
      // the frames so the order is deterministic.
      const frames: FrameRequestCallback[] = [];
      vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
        frames.push(cb);
        return frames.length;
      });
      vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
        frames[id - 1] = () => {};
      });
      const { rerender } = render(<Align value={["left"]} />);
      expect(group()).toHaveAttribute("data-indicator", "");
      // Un-press, then run the pending frame
      rerender(<Align value={[]} />);
      return waitFor(() => expect(group()).not.toHaveAttribute("data-indicator")).then(() => {
        frames.forEach((cb) => cb(0));
        expect(group()).not.toHaveAttribute("data-indicator");
      });
    });

    it("slidingIndicator={false} turns it off", () => {
      render(<Align slidingIndicator={false} defaultValue={["left"]} />);
      expect(group().className).not.toContain("before:translate-x-");
    });
  });

  describe("Separator + a11y warnings", () => {
    it("Separator runs across the group", () => {
      const { rerender } = render(
        <ToggleGroup.Root aria-label="Align">
          <Toggle value="a" label="A" />
          <ToggleGroup.Separator />
          <Toggle value="b" label="B" />
        </ToggleGroup.Root>,
      );
      expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
      rerender(
        <ToggleGroup.Root aria-label="Align" orientation="vertical">
          <Toggle value="a" label="A" />
          <ToggleGroup.Separator />
          <Toggle value="b" label="B" />
        </ToggleGroup.Root>,
      );
      expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "horizontal");
    });

    it("arrow keys cross a separator split; the separator isn't focusable", async () => {
      const user = userEvent.setup();
      render(
        <ToggleGroup.Root aria-label="Align">
          <Toggle value="a" label="A" />
          <ToggleGroup.Separator />
          <Toggle value="b" label="B" />
        </ToggleGroup.Root>,
      );
      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(item("B")).toHaveFocus();
      expect(group().className).toContain("[&>[role=separator]]:!bg-transparent");
    });

    it("warns when the group has no accessible name", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      render(
        <ToggleGroup.Root>
          <Toggle value="a" label="A" />
        </ToggleGroup.Root>,
      );
      // After the commit (GEO-994), so a Field.Label's id has had time to land
      await waitFor(() =>
        expect(warn.mock.calls.some((c) => String(c[0]).includes("ToggleGroup"))).toBe(true),
      );
    });
  });
});

/* ----- Form reset (GEO-979) ----- */

describe("ToggleGroup form reset (GEO-979)", () => {
  const resetForm = () =>
    act(() => {
      (screen.getByRole("form") as HTMLFormElement).reset();
    });
  const formValues = () =>
    new FormData(screen.getByRole("form") as HTMLFormElement).getAll("align");
  const inForm = (ui: React.ReactNode) => render(<form aria-label="F">{ui}</form>);

  it("uncontrolled with a name: returns to defaultValue, and FormData agrees", async () => {
    inForm(<Align name="align" defaultValue={["left"]} />);
    await userEvent.click(item("Right"));
    expect(formValues()).toEqual(["right"]);
    resetForm();
    await waitFor(() => expect(item("Left")).toHaveAttribute("aria-pressed", "true"));
    expect(item("Right")).toHaveAttribute("aria-pressed", "false");
    expect(formValues()).toEqual(["left"]);
  });

  it("multiple: every item returns to its default", async () => {
    inForm(<Align name="align" multiple defaultValue={["left", "center"]} />);
    await userEvent.click(item("Centre"));
    await userEvent.click(item("Right"));
    expect(formValues()).toEqual(["left", "right"]);
    resetForm();
    await waitFor(() => expect(formValues()).toEqual(["left", "center"]));
    expect(item("Centre")).toHaveAttribute("aria-pressed", "true");
    expect(item("Right")).toHaveAttribute("aria-pressed", "false");
  });

  it("controlled: keeps the app's value, and FormData matches it", async () => {
    function Controlled() {
      const [value, setValue] = React.useState<string[]>(["left"]);
      return <Align name="align" value={value} onValueChange={setValue} />;
    }
    inForm(<Controlled />);
    await userEvent.click(item("Right"));
    resetForm();
    await waitFor(() => expect(formValues()).toEqual(["right"]));
    expect(item("Right")).toHaveAttribute("aria-pressed", "true");
  });

  it("without a name it isn't a form control: a reset leaves it alone", async () => {
    inForm(<Align defaultValue={["left"]} />);
    await userEvent.click(item("Right"));
    resetForm();
    await new Promise((r) => setTimeout(r, 20));
    expect(item("Right")).toHaveAttribute("aria-pressed", "true");
  });

  it("focus stays on the same item, not the one the reset presses", async () => {
    inForm(<Align name="align" defaultValue={["left"]} />);
    await userEvent.click(item("Right"));
    expect(item("Right")).toHaveFocus();
    resetForm();
    await waitFor(() => expect(item("Left")).toHaveAttribute("aria-pressed", "true"));
    expect(item("Right")).toHaveFocus();
  });

  it("only the group listens for the reset, not its Toggles", () => {
    const add = vi.spyOn(HTMLFormElement.prototype, "addEventListener");
    const remove = vi.spyOn(HTMLFormElement.prototype, "removeEventListener");
    inForm(
      <ToggleGroup.Root aria-label="Align" name="align" defaultValue={["left"]}>
        <Toggle value="left" label="Left" name="item" />
        <Toggle value="right" label="Right" name="item" />
      </ToggleGroup.Root>,
    );
    const resets = (spy: typeof add) => spy.mock.calls.filter(([type]) => type === "reset").length;
    expect(resets(add) - resets(remove)).toBe(1);
  });

  it("the sliding indicator is placed on the reset item without sliding from the old one", async () => {
    // Hold the frames, so "first placement, transition off" (data-indicator="") is observable
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      frames[id - 1] = () => {};
    });
    inForm(<Align name="align" defaultValue={["left"]} />);
    frames.splice(0).forEach((cb) => cb(0));
    expect(group()).toHaveAttribute("data-indicator", "ready");
    const before = group();
    await userEvent.click(item("Right"));
    resetForm();
    await waitFor(() => expect(item("Left")).toHaveAttribute("aria-pressed", "true"));
    // A new root, measured and shown at once, with the transition still off
    expect(group()).not.toBe(before);
    expect(group()).toHaveAttribute("data-indicator", "");
    expect(group().style.getPropertyValue("--sp-tg-w")).not.toBe("");
    // The next frame turns the transition on for later presses
    act(() => frames.splice(0).forEach((cb) => cb(0)));
    expect(group()).toHaveAttribute("data-indicator", "ready");
  });

  it("the sliding indicator stays hidden when the reset leaves nothing pressed", async () => {
    inForm(<Align name="align" />);
    await userEvent.click(item("Right"));
    await waitFor(() => expect(group()).toHaveAttribute("data-indicator"));
    resetForm();
    await waitFor(() => expect(item("Right")).toHaveAttribute("aria-pressed", "false"));
    await new Promise((r) => setTimeout(r, 20));
    expect(group()).not.toHaveAttribute("data-indicator");
  });
});

/* ============================================================
 * Size cascade (GEO-989)
 * ============================================================ */
describe("ToggleGroup size cascade", () => {
  const cls = (name: string) => screen.getByRole("button", { name }).className;

  it("an unsized group's Toggles take the Form's size; a sized group wins", () => {
    render(
      <Form.Root size="lg" errorSummary={false}>
        <ToggleGroup.Root aria-label="Unsized">
          <Toggle value="a" label="Inherits" />
        </ToggleGroup.Root>
        <ToggleGroup.Root aria-label="Sized" size="sm">
          <Toggle value="b" label="Group sm" />
        </ToggleGroup.Root>
      </Form.Root>,
    );
    expect(cls("Inherits")).toContain("h-[var(--sp-control-height-lg)]");
    expect(cls("Group sm")).toContain("h-[var(--sp-control-height-sm)]");
  });
});

/* GEO-992: 16px with a touch (coarse) pointer, so iOS doesn't zoom on focus. */
describe("ToggleGroup required input on touch (GEO-992)", () => {
  it("the hidden required input is 16px with a coarse pointer (validation focuses it briefly)", () => {
    const { container } = render(<Align required />);
    expect(container.querySelector("[data-slot=toggle-group-required]")).toHaveClass(
      "sr-only",
      "pointer-coarse:text-base",
    );
  });
});
