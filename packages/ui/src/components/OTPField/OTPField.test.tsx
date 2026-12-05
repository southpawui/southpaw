import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OTPField, defaultSlotLabel, type OTPFieldRootProps } from "./OTPField";
import { Field } from "../Field/Field";
import { Form } from "../Form/Form";
import { SizeProvider } from "../SizeProvider/SizeProvider";

function Labelled({ invalid, ...root }: OTPFieldRootProps & { invalid?: boolean }) {
  return (
    <Field.Root invalid={invalid}>
      <Field.Label>Verification code</Field.Label>
      <OTPField.Root {...root} />
    </Field.Root>
  );
}

const slots = (c: HTMLElement) =>
  Array.from(c.querySelectorAll<HTMLInputElement>("[data-slot='otp-field-input']"));
const root = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-slot='otp-field']")!;

afterEach(() => vi.restoreAllMocks());

describe("OTPField", () => {
  describe("auto-render", () => {
    it("renders `length` slots inside a group labelled by the Field", () => {
      const { container } = render(<Labelled length={6} />);
      expect(slots(container)).toHaveLength(6);
      expect(screen.getByRole("group", { name: "Verification code" })).toBe(root(container));
    });

    it("derives length from groups and inserts a separator between groups", () => {
      const { container } = render(<Labelled groups={[3, 3]} />);
      expect(slots(container)).toHaveLength(6);
      expect(container.querySelectorAll("[data-slot='otp-field-group']")).toHaveLength(2);
      expect(screen.getAllByRole("separator")).toHaveLength(1);
    });

    it("renders n-1 separators for n groups", () => {
      render(<Labelled groups={[2, 2, 2]} />);
      expect(screen.getAllByRole("separator")).toHaveLength(2);
    });

    it("accepts a separator node and wraps it in a separator", () => {
      render(<Labelled groups={[3, 3]} separator={<span>·</span>} />);
      expect(screen.getByRole("separator")).toHaveTextContent("·");
    });

    it("accepts a separator function of the index", () => {
      render(<Labelled groups={[2, 2, 2]} separator={(i) => `#${i}`} />);
      expect(screen.getAllByRole("separator").map((s) => s.textContent)).toEqual(["#0", "#1"]);
    });

    it("renders no separator when separator is null", () => {
      const { container } = render(<Labelled groups={[3, 3]} separator={null} />);
      expect(screen.queryByRole("separator")).not.toBeInTheDocument();
      expect(container.querySelectorAll("[data-slot='otp-field-group']")).toHaveLength(2);
    });

    it("warns once and falls back to `length` slots when groups don't add up", () => {
      // Regression (sign-off /improve): the warning ran on every render, and the mismatched
      // groups rendered 5 slots against length 6, which Base UI can't drive.
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const { container, rerender } = render(<Labelled length={6} groups={[3, 2]} />);
      rerender(<Labelled length={6} groups={[3, 2]} placeholder="○" />);
      const ours = warn.mock.calls.filter((c) => String(c[0]).includes("add up to 5"));
      expect(ours).toHaveLength(1);
      expect(slots(container)).toHaveLength(6);
      expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    });

    it("renders children instead of auto-rendering (manual composition)", () => {
      const { container } = render(
        <Field.Root>
          <Field.Label>Code</Field.Label>
          <OTPField.Root length={2}>
            <OTPField.Input />
            <OTPField.Input aria-label="Second" />
          </OTPField.Root>
        </Field.Root>,
      );
      expect(slots(container)).toHaveLength(2);
      expect(screen.getByRole("textbox", { name: "Second" })).toBeInTheDocument();
    });
  });

  describe("slot labels", () => {
    it('names slots 2..N "Character n of N"; slot 1 uses the Field label', () => {
      const { container } = render(<Labelled length={4} />);
      const s = slots(container);
      expect(s[0]).not.toHaveAttribute("aria-label");
      expect(s[0]).toHaveAttribute("aria-labelledby");
      expect(s.slice(1).map((i) => i.getAttribute("aria-label"))).toEqual([
        "Character 2 of 4",
        "Character 3 of 4",
        "Character 4 of 4",
      ]);
    });

    it("counts across groups", () => {
      const { container } = render(<Labelled groups={[3, 3]} />);
      expect(slots(container)[4]).toHaveAttribute("aria-label", "Character 5 of 6");
    });

    it("uses getSlotLabel for translation", () => {
      render(<Labelled length={3} getSlotLabel={(i, n) => `Caractère ${i + 1} sur ${n}`} />);
      expect(screen.getByRole("textbox", { name: "Caractère 3 sur 3" })).toBeInTheDocument();
    });

    it("exposes the default label function", () => {
      expect(defaultSlotLabel(1, 6)).toBe("Character 2 of 6");
    });
  });

  describe("behaviour", () => {
    it("fills slots as you type and calls onValueComplete", async () => {
      const user = userEvent.setup();
      const onComplete = vi.fn();
      const { container } = render(<Labelled length={4} onValueComplete={onComplete} />);
      await user.click(slots(container)[0]);
      await user.keyboard("1234");
      expect(slots(container).map((s) => s.value)).toEqual(["1", "2", "3", "4"]);
      expect(onComplete).toHaveBeenCalledWith("1234", expect.anything());
    });

    it("rejects letters with the default numeric validation", async () => {
      const user = userEvent.setup();
      const { container } = render(<Labelled length={4} />);
      await user.click(slots(container)[0]);
      await user.keyboard("a1");
      expect(slots(container)[0].value).toBe("1");
    });

    it("blurs on complete when blurOnComplete is set (and still calls onValueComplete)", async () => {
      const user = userEvent.setup();
      const onComplete = vi.fn();
      const { container } = render(
        <Labelled length={3} blurOnComplete onValueComplete={onComplete} />,
      );
      await user.click(slots(container)[0]);
      await user.keyboard("123");
      expect(onComplete).toHaveBeenCalled();
      expect(root(container).contains(document.activeElement)).toBe(false);
    });

    it("keeps focus on complete by default", async () => {
      const user = userEvent.setup();
      const { container } = render(<Labelled length={3} />);
      await user.click(slots(container)[0]);
      await user.keyboard("123");
      expect(root(container).contains(document.activeElement)).toBe(true);
    });

    it("selects a filled slot's character on focus natively (no prop needed)", async () => {
      const user = userEvent.setup();
      const { container } = render(<Labelled length={3} defaultValue="123" />);
      const second = slots(container)[1];
      await user.click(second);
      expect([second.selectionStart, second.selectionEnd]).toEqual([0, 1]);
    });

    it("masks slots with mask", () => {
      const { container } = render(<Labelled length={3} mask />);
      expect(slots(container).every((s) => s.type === "password")).toBe(true);
    });

    it("is a single tab stop", () => {
      const { container } = render(<Labelled length={4} />);
      expect(slots(container).filter((s) => s.tabIndex === 0)).toHaveLength(1);
    });
  });

  describe("states + styling", () => {
    it("applies the placeholder to every slot", () => {
      const { container } = render(<Labelled length={3} placeholder="○" />);
      expect(slots(container).every((s) => s.placeholder === "○")).toBe(true);
    });

    it("valid sets data-success and a success border", () => {
      const { container } = render(<Labelled length={3} valid />);
      expect(root(container)).toHaveAttribute("data-success");
      expect(slots(container)[0].className).toContain("border-success");
    });

    it("warning overrides valid", () => {
      const { container } = render(<Labelled length={3} valid warning />);
      expect(root(container)).toHaveAttribute("data-warning");
      expect(root(container)).not.toHaveAttribute("data-success");
      expect(slots(container)[0].className).toContain("border-warning");
      expect(slots(container)[0].className).not.toContain("border-success");
    });

    it("marks slots aria-invalid when the field fails validation on submit", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <Form.Root aria-label="Verify">
          <Field.Root name="code">
            <Field.Label>Code</Field.Label>
            <OTPField.Root length={3} required />
          </Field.Root>
          <button type="submit">Verify</button>
        </Form.Root>,
      );
      expect(slots(container)[0]).not.toHaveAttribute("aria-invalid");
      await user.click(screen.getByRole("button", { name: "Verify" }));
      for (const slot of slots(container)) {
        expect(slot).toHaveAttribute("data-invalid");
        expect(slot).toHaveAttribute("aria-invalid", "true");
      }
    });

    it("marks slots aria-invalid from Field", () => {
      const { container } = render(<Labelled length={3} invalid />);
      expect(slots(container)[0]).toHaveAttribute("aria-invalid", "true");
    });

    it("disables every slot", () => {
      const { container } = render(<Labelled length={3} disabled />);
      expect(slots(container).every((s) => s.disabled)).toBe(true);
    });

    it.each([
      ["sm", "--sp-control-height-sm", "text-sm"],
      ["md", "--sp-control-height)", "text-lg"],
      ["lg", "--sp-control-height-lg", "text-xl"],
    ] as const)("size %s maps to %s", (size, token, text) => {
      const { container } = render(<Labelled length={2} size={size} />);
      expect(root(container)).toHaveAttribute("data-size", size);
      expect(root(container).className).toContain(token);
      expect(slots(container)[0].className).toContain(text);
    });

    it("attached removes the gap and rounds only the group ends", () => {
      const { container } = render(<Labelled groups={[2, 2]} attached />);
      expect(root(container)).toHaveAttribute("data-attached");
      const group = container.querySelector("[data-slot='otp-field-group']")!;
      expect(group.className).not.toContain("gap-");
      expect(slots(container)[0].className).toContain("rounded-none");
      expect(slots(container)[0].className).toContain("[span:first-child>&]:rounded-s-");
    });

    it("lets slots shrink on narrow screens, but not below 24px", () => {
      // Regression (sign-off /improve): fixed-size slots overflowed 375px phones
      // (e.g. 6 ungrouped slots at comfortable density = 348px).
      const { container } = render(<Labelled length={8} />);
      const slot = container.querySelector("[data-slot='otp-field-slot']")!;
      expect(slot.className).toContain("shrink");
      expect(slot.className).toContain("min-w-6");
      expect(slot.className).toContain("w-[var(--sp-otp-size)]");
      expect(slots(container)[0].className).toContain("aspect-square");
      expect(container.querySelector("[data-slot='otp-field-group']")!.className).toContain(
        "min-w-0",
      );
    });

    it("wraps each slot for the fake caret, which is hidden in forced colours", () => {
      const { container } = render(<Labelled length={2} />);
      const slot = container.querySelector("[data-slot='otp-field-slot']")!;
      expect(slot.className).toContain("after:animate-pulse");
      expect(slot.className).toContain("motion-reduce:after:animate-none");
      expect(slot.className).toContain("forced-colors:after:!hidden");
    });
  });

  describe("className", () => {
    it("accepts a state function on Root and Input", () => {
      const { container } = render(
        <Field.Root>
          <Field.Label>Code</Field.Label>
          <OTPField.Root length={1} disabled className={(s) => (s.disabled ? "root-off" : "")}>
            <OTPField.Input className={(s) => (s.disabled ? "slot-off" : "")} />
          </OTPField.Root>
        </Field.Root>,
      );
      expect(root(container)).toHaveClass("root-off", "flex");
      expect(slots(container)[0]).toHaveClass("slot-off", "tabular-nums");
    });
  });
});

/* ============================================================
 * Size cascade (GEO-989)
 * ============================================================ */
describe("OTPField size cascade", () => {
  it("takes a Form's size; a Field beats it; its own prop beats both", () => {
    const { container } = render(
      <Form.Root size="lg" errorSummary={false}>
        <Labelled length={4} />
        <Field.Root size="sm">
          <Field.Label>Field sm</Field.Label>
          <OTPField.Root length={4} />
        </Field.Root>
        <Field.Root size="sm">
          <Field.Label>Prop md</Field.Label>
          <OTPField.Root length={4} size="md" />
        </Field.Root>
      </Form.Root>,
    );
    const sizes = [...container.querySelectorAll("[data-slot='otp-field']")].map((r) =>
      r.getAttribute("data-size"),
    );
    expect(sizes).toEqual(["lg", "sm", "md"]);
  });

  it("takes a SizeProvider's size", () => {
    const { container } = render(
      <SizeProvider size="sm">
        <Labelled length={4} />
      </SizeProvider>,
    );
    expect(root(container)).toHaveAttribute("data-size", "sm");
  });
});

/* GEO-992: 16px with a touch (coarse) pointer, so iOS doesn't zoom on focus. Measured in
   Playwright with a coarse pointer; here, the class that does it is on the element. */
describe("OTPField text size on touch (GEO-992)", () => {
  it("sm: 14px, 16px with a coarse pointer", () => {
    const { container } = render(<Labelled length={4} size="sm" />);
    for (const slot of slots(container)) {
      expect(slot).toHaveClass("text-sm", "pointer-coarse:text-base");
    }
  });

  it("md and lg are already over 16px", () => {
    const { container } = render(<Labelled length={4} />);
    for (const slot of slots(container)) {
      expect(slot).toHaveClass("text-lg");
      expect(slot).not.toHaveClass("pointer-coarse:text-base");
    }
  });
});

/* ============================================================
 * Warning from the Field (GEO-955)
 * ============================================================ */
describe("OTPField warning (GEO-955)", () => {
  const warned = () =>
    [...document.querySelectorAll("[data-slot='otp-field']")].map((e) =>
      e.hasAttribute("data-warning"),
    );

  it("takes the Field.Root's warning, without aria-invalid; its own prop wins", () => {
    render(
      <>
        <Field.Root warning>
          <Field.Label>A</Field.Label>
          <OTPField.Root length={4} />
        </Field.Root>
        <Field.Root warning>
          <Field.Label>B</Field.Label>
          <OTPField.Root length={4} warning={false} />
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
        <OTPField.Root length={4} disabled />
      </Field.Root>,
    );
    expect(warned()).toEqual([false]);
  });
});

/* ============================================================
 * Messages on the slot you enter on (GEO-988)
 * ============================================================ */
describe("OTPField slot messages (GEO-988)", () => {
  function Code(props: { invalid?: boolean; warning?: boolean; defaultValue?: string }) {
    return (
      <>
        <button type="button">Before</button>
        <Field.Root invalid={props.invalid} warning={props.warning}>
          <Field.Label>Verification code</Field.Label>
          <OTPField.Root length={4} defaultValue={props.defaultValue} />
          <Field.Description>We sent a 4-digit code.</Field.Description>
          {props.invalid && <Field.Error>Enter the full code.</Field.Error>}
          <Field.Warning>This code expires soon.</Field.Warning>
        </Field.Root>
        <button type="button">After</button>
      </>
    );
  }
  const slotsOf = () =>
    Array.from(document.querySelectorAll<HTMLInputElement>("[data-slot='otp-field-input']"));
  const described = () =>
    slotsOf()
      .map((s) => (s.hasAttribute("aria-describedby") ? 1 : 0))
      .join("");
  const textOf = (el: HTMLElement) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" | ");

  it("Tab in: the entered slot is described by the hint and error; the group keeps its own", async () => {
    const user = userEvent.setup();
    render(<Code invalid />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    expect(document.activeElement).toBe(slotsOf()[0]);
    expect(described()).toBe("1000");
    expect(textOf(slotsOf()[0]!)).toContain("We sent a 4-digit code.");
    expect(textOf(slotsOf()[0]!)).toContain("Enter the full code.");
    expect(document.querySelector("[data-slot='otp-field']")).toHaveAttribute("aria-describedby");
  });

  it("leaving the group clears the slot's description", async () => {
    const user = userEvent.setup();
    render(<Code invalid />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    expect(described()).toBe("1000");
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
    expect(described()).toBe("0000");
  });

  it("typing moves to the next slot without re-reading the messages", async () => {
    const user = userEvent.setup();
    render(<Code invalid />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    await user.keyboard("1");
    expect(document.activeElement).toBe(slotsOf()[1]);
    expect(described()).toBe("0000");
  });

  it("Shift+Tab in from after the field describes the slot it lands on", async () => {
    const user = userEvent.setup();
    render(<Code invalid defaultValue="12" />);
    await user.click(screen.getByRole("button", { name: "After" }));
    await user.tab({ shift: true });
    const i = slotsOf().indexOf(document.activeElement as HTMLInputElement);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(described()).toBe(["0", "0", "0", "0"].map((d, j) => (j === i ? "1" : d)).join(""));
  });

  it("a click from outside describes the clicked slot; arrows inside don't", async () => {
    const user = userEvent.setup();
    render(<Code defaultValue="1234" />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.click(slotsOf()[3]!);
    expect(document.activeElement).toBe(slotsOf()[3]);
    expect(described()).toBe("0001");
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(slotsOf()[2]);
    expect(described()).toBe("0000");
  });

  it("a click past the first empty slot: Base UI moves focus there, and the description follows", async () => {
    const user = userEvent.setup();
    render(<Code invalid defaultValue="12" />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.click(slotsOf()[3]!);
    const i = slotsOf().indexOf(document.activeElement as HTMLInputElement);
    expect(described()).toBe(["0", "0", "0", "0"].map((d, j) => (j === i ? "1" : d)).join(""));
    expect(textOf(slotsOf()[i]!)).toContain("Enter the full code.");
  });

  it("a warning is read on entry too, without aria-invalid", async () => {
    const user = userEvent.setup();
    render(<Code warning />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    expect(textOf(slotsOf()[0]!)).toContain("This code expires soon.");
    expect(slotsOf()[0]).not.toHaveAttribute("aria-invalid");
  });

  it("after typing, leaving and coming back reads the messages again", async () => {
    const user = userEvent.setup();
    render(<Code invalid />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    await user.keyboard("1");
    expect(described()).toBe("0000");
    await user.tab();
    await user.tab({ shift: true });
    const i = slotsOf().indexOf(document.activeElement as HTMLInputElement);
    expect(i).toBe(1);
    expect(described()).toBe("0100");
  });

  it("a message that appears while you're on the entry slot is added to it", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Code />);
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    expect(textOf(slotsOf()[0]!)).not.toContain("Enter the full code.");
    rerender(<Code invalid />);
    await waitFor(() => expect(textOf(slotsOf()[0]!)).toContain("Enter the full code."));
  });

  it("works when rendered into another window (an iframe)", () => {
    const frame = document.createElement("iframe");
    document.body.appendChild(frame);
    const doc = frame.contentDocument!;
    const host = doc.createElement("div");
    doc.body.appendChild(host);
    render(<OTPField.Root length={4} aria-label="Code" aria-describedby="hint" />, {
      container: host,
    });
    const slots = Array.from(
      doc.querySelectorAll<HTMLInputElement>("[data-slot='otp-field-input']"),
    );
    act(() => slots[0]!.focus());
    expect(slots[0]).toHaveAttribute("aria-describedby", "hint");
    fireEvent.keyDown(slots[0]!, { key: "ArrowRight" });
    act(() => slots[1]!.focus());
    expect(slots.map((el) => (el.hasAttribute("aria-describedby") ? 1 : 0)).join("")).toBe("0000");
    frame.remove();
  });

  it("still calls the consumer's onBlur and onKeyDownCapture", async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onKeyDownCapture = vi.fn();
    render(
      <>
        <button type="button">Before</button>
        <OTPField.Root
          length={4}
          aria-label="Code"
          onBlur={onBlur}
          onKeyDownCapture={onKeyDownCapture}
        />
        <button type="button">After</button>
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    await user.keyboard("1");
    expect(onKeyDownCapture).toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "After" }));
    expect(onBlur).toHaveBeenCalled();
  });

  it("still calls the consumer's onFocus", async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    render(
      <>
        <button type="button">Before</button>
        <OTPField.Root length={4} aria-label="Code" onFocus={onFocus} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Before" }));
    await user.tab();
    expect(onFocus).toHaveBeenCalled();
  });
});
