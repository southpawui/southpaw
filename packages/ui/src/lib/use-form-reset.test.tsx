import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import { FormResetOwner, useFormResetKey, type FormResetOptions } from "./use-form-reset";

/* A probe control: shows its key (how many resets it has seen) and can hold focus. */
function Probe({
  label = "probe",
  children,
  ...options
}: FormResetOptions & { label?: string; children?: React.ReactNode }) {
  const [key, ref] = useFormResetKey<HTMLDivElement>(options);
  return (
    <div ref={ref} key={key} data-testid={label} data-key={key}>
      <button type="button">{label} first</button>
      <button type="button">{label} second</button>
      {children}
    </div>
  );
}

const keyOf = (label = "probe") => screen.getByTestId(label).getAttribute("data-key");
const form = (name: string) => screen.getByRole("form", { name }) as HTMLFormElement;
const reset = (name = "F") => act(() => form(name).reset());
const settle = () => act(() => new Promise((r) => setTimeout(r, 10)));

describe("useFormResetKey (GEO-979)", () => {
  it("bumps the key after its form resets, and runs onReset in the same batch", async () => {
    const onReset = vi.fn();
    render(
      <form aria-label="F">
        <Probe onReset={onReset} />
      </form>,
    );
    expect(keyOf()).toBe("0");
    reset();
    // Deferred: the reset event fires before the browser resets the controls
    expect(keyOf()).toBe("0");
    await waitFor(() => expect(keyOf()).toBe("1"));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("ignores a cancelled reset", async () => {
    const onReset = vi.fn();
    render(
      <form aria-label="F" onReset={(e) => e.preventDefault()}>
        <Probe onReset={onReset} />
      </form>,
    );
    reset();
    await settle();
    expect(keyOf()).toBe("0");
    expect(onReset).not.toHaveBeenCalled();
  });

  it("ignores another form's reset", async () => {
    render(
      <>
        <form aria-label="F">
          <Probe />
        </form>
        <form aria-label="Other" />
      </>,
    );
    reset("Other");
    await settle();
    expect(keyOf()).toBe("0");
  });

  it("outside a form it does nothing (and doesn't throw)", async () => {
    render(<Probe />);
    await settle();
    expect(keyOf()).toBe("0");
  });

  it("enabled: false doesn't listen", async () => {
    render(
      <form aria-label="F">
        <Probe enabled={false} />
      </form>,
    );
    reset();
    await settle();
    expect(keyOf()).toBe("0");
  });

  it("`form` (an id) ties it to a form it isn't inside, like a native control's form attribute", async () => {
    render(
      <>
        <form aria-label="F" id="settings" />
        <Probe form="settings" />
      </>,
    );
    reset();
    await waitFor(() => expect(keyOf()).toBe("1"));
  });

  it("inside a FormResetOwner it leaves the reset to the owner", async () => {
    render(
      <form aria-label="F">
        <Probe label="owner">
          <FormResetOwner>
            <Probe label="item" />
          </FormResetOwner>
        </Probe>
      </form>,
    );
    reset();
    await waitFor(() => expect(keyOf("owner")).toBe("1"));
    // The item remounted with its owner, but kept its own key: it never bumped it itself
    expect(keyOf("item")).toBe("0");
  });

  it("puts focus back on the same element in the new tree", async () => {
    render(
      <form aria-label="F">
        <Probe />
      </form>,
    );
    const before = screen.getByRole("button", { name: "probe second" });
    act(() => before.focus());
    reset();
    await waitFor(() => expect(keyOf()).toBe("1"));
    const after = screen.getByRole("button", { name: "probe second" });
    expect(after).not.toBe(before);
    expect(after).toHaveFocus();
  });

  it("leaves focus alone when it was outside the control", async () => {
    render(
      <form aria-label="F">
        <Probe />
        <button type="button">Elsewhere</button>
      </form>,
    );
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());
    reset();
    await waitFor(() => expect(keyOf()).toBe("1"));
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("if the focused element is gone after the remount, focuses the nearest one left", async () => {
    // The remounted tree has fewer buttons (like an editable Slider losing a handle)
    function Shrinks() {
      const [count, setCount] = React.useState(3);
      const [key, ref] = useFormResetKey<HTMLDivElement>({ onReset: () => setCount(1) });
      return (
        <div ref={ref} key={key} data-testid="probe" data-key={key}>
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button">
              Handle {i + 1}
            </button>
          ))}
        </div>
      );
    }
    render(
      <form aria-label="F">
        <Shrinks />
      </form>,
    );
    act(() => screen.getByRole("button", { name: "Handle 3" }).focus());
    reset();
    await waitFor(() => expect(keyOf()).toBe("1"));
    expect(screen.getByRole("button", { name: "Handle 1" })).toHaveFocus();
  });
});
