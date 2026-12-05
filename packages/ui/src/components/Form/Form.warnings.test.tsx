import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Form, type StandardSchemaV1 } from "./Form";
import { Field } from "../Field/Field";
import { Input } from "../Input/Input";

/* ============================================================
 * Validation warnings that don't block submit (GEO-999)
 * ============================================================ */

afterEach(() => {
  vi.restoreAllMocks();
  document.title = "";
});

const required = (message: string) => (value: unknown) =>
  value == null || String(value).trim() === "" ? message : null;

/** A short email domain is suspicious, not wrong. */
const checkDomain = (value: unknown) =>
  typeof value === "string" && value.endsWith("@gmial.com")
    ? "Check the domain: did you mean gmail.com?"
    : null;

/** A minimal Standard Schema: issues for the names `check` returns. */
function schema(check: (v: Record<string, unknown>) => Record<string, string>): StandardSchemaV1 {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value) => {
        const found = check(value as Record<string, unknown>);
        const issues = Object.entries(found).map(([name, message]) => ({ message, path: [name] }));
        return issues.length ? { issues } : { value };
      },
    },
  };
}

const textbox = (name: string) => screen.getByRole("textbox", { name });
const warningOf = (label: string) =>
  textbox(label).closest("[data-slot=field]")!.querySelector("[data-slot=field-warning]");
const summary = () => document.querySelector<HTMLElement>("[data-slot=error-summary]");

function Contact(props: Partial<React.ComponentProps<typeof Form.Root>> & { withError?: boolean }) {
  const { withError, ...root } = props;
  return (
    <Form.Root aria-label="Contact" {...root}>
      <Field.Root
        name="email"
        validate={withError ? required("Enter your email address") : undefined}
        warn={checkDomain}
      >
        <Field.Label>Email address</Field.Label>
        <Input />
        <Field.Error />
        <Field.Warning />
      </Field.Root>
      <Field.Root name="phone">
        <Field.Label>Phone</Field.Label>
        <Input />
        <Field.Warning />
      </Field.Root>
      <Form.Submit>Continue</Form.Submit>
    </Form.Root>
  );
}

describe("Field.Root warn (GEO-999)", () => {
  it("shows on blur, not while typing the first time; amber, described, never aria-invalid", async () => {
    const user = userEvent.setup();
    render(<Contact />);
    await user.type(textbox("Email address"), "sam@gmial.com");
    expect(warningOf("Email address")).toBeNull();
    await user.tab();
    await waitFor(() =>
      expect(warningOf("Email address")).toHaveTextContent(
        "Warning: Check the domain: did you mean gmail.com?",
      ),
    );
    const input = textbox("Email address");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input.getAttribute("aria-describedby")).toContain(warningOf("Email address")!.id);
    // Amber from the Field's warning context (GEO-955), no live region
    expect(input.closest("[data-warning]")).not.toBeNull();
    expect(warningOf("Email address")).not.toHaveAttribute("aria-live");
    expect(warningOf("Email address")).not.toHaveAttribute("role");
  });

  it("re-checks on every change while it shows, so fixing the value clears it", async () => {
    const user = userEvent.setup();
    render(<Contact />);
    await user.type(textbox("Email address"), "sam@gmial.com");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).not.toBeNull());
    await user.clear(textbox("Email address"));
    await user.type(textbox("Email address"), "sam@gmail.com");
    await waitFor(() => expect(warningOf("Email address")).toBeNull());
  });

  it("doesn't block submit; onFormSubmit gets details.warnings by name", async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(<Contact onFormSubmit={onFormSubmit} />);
    await user.type(textbox("Email address"), "sam@gmial.com");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1));
    const [values, details] = onFormSubmit.mock.calls[0]!;
    expect(values).toMatchObject({ email: "sam@gmial.com" });
    expect(details.warnings).toEqual({ email: ["Check the domain: did you mean gmail.com?"] });
    expect(summary()?.textContent ?? "").not.toContain("Check the domain");
  });

  it("an error still blocks, and hides the validated warning while it shows", async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(
      <Form.Root aria-label="Contact" onFormSubmit={onFormSubmit}>
        <Field.Root
          name="email"
          validate={(v) => (String(v).includes("@") ? null : "Enter an email address with an @")}
          warn={() => "Always warned"}
        >
          <Field.Label>Email address</Field.Label>
          <Input />
          <Field.Error />
          <Field.Warning />
        </Field.Root>
        <Form.Submit>Continue</Form.Submit>
      </Form.Root>,
    );
    await user.type(textbox("Email address"), "nope");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).not.toBeNull());
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(textbox("Email address")).toHaveAttribute("aria-invalid", "true"));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(warningOf("Email address")).toBeNull();
    // Not in the error summary either
    await waitFor(() => expect(summary()).not.toBeNull());
    expect(summary()!.textContent).not.toContain("Always warned");
  });

  it("runs on blur whatever the error validationMode (onSubmit here)", async () => {
    const user = userEvent.setup();
    render(<Contact validationMode="onSubmit" />);
    await user.type(textbox("Email address"), "sam@gmial.com");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).not.toBeNull());
  });

  it("works outside a Form", async () => {
    const user = userEvent.setup();
    render(
      <Field.Root warn={checkDomain}>
        <Field.Label>Email address</Field.Label>
        <Input />
        <Field.Warning />
      </Field.Root>,
    );
    await user.type(textbox("Email address"), "sam@gmial.com");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).not.toBeNull());
  });
});

describe("Form.Root warnings and warningSchema (GEO-999)", () => {
  it("`warnings` by name show at once, never block, and aren't in the summary", async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(
      <Contact
        warnings={{ phone: "This number has had 3 failed deliveries" }}
        onFormSubmit={onFormSubmit}
      />,
    );
    expect(warningOf("Phone")).toHaveTextContent("This number has had 3 failed deliveries");
    expect(textbox("Phone")).not.toHaveAttribute("aria-invalid");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1));
    expect(onFormSubmit.mock.calls[0]![1].warnings).toEqual({
      phone: ["This number has had 3 failed deliveries"],
    });
    expect(summary()?.textContent ?? "").not.toContain("failed deliveries");
  });

  it("warningSchema: a field's warning shows once it's left; others wait for submit", async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    const ws = schema((v) => {
      const out: Record<string, string> = {};
      if (!String(v.phone ?? "").startsWith("+")) out.phone = "Add the country code";
      if (String(v.email ?? "").endsWith(".con")) out.email = "Did you mean .com?";
      return out;
    });
    render(<Contact warningSchema={ws} onFormSubmit={onFormSubmit} />);
    await user.type(textbox("Email address"), "sam@example.con");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).toHaveTextContent("Did you mean .com?"));
    // Phone hasn't been visited yet
    expect(warningOf("Phone")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1));
    expect(onFormSubmit.mock.calls[0]![1].warnings).toEqual({
      email: ["Did you mean .com?"],
      phone: ["Add the country code"],
    });
    await waitFor(() => expect(warningOf("Phone")).toHaveTextContent("Add the country code"));
  });

  it("a reset clears schema warnings", async () => {
    const user = userEvent.setup();
    const ws = schema((v): Record<string, string> =>
      String(v.email ?? "").endsWith(".con") ? { email: "Did you mean .com?" } : {},
    );
    render(<Contact warningSchema={ws} />);
    await user.type(textbox("Email address"), "sam@example.con");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).not.toBeNull());
    (screen.getByRole("form", { name: "Contact" }) as HTMLFormElement).reset();
    await waitFor(() => expect(warningOf("Email address")).toBeNull());
  });

  it("an async warningSchema that resolves out of order: the latest check wins", async () => {
    const user = userEvent.setup();
    // Warned while the value contains "bad". A value ending in "1" is checked slowly, so its
    // (warned) result lands after the next, fast (clean) check: the stale one must be ignored.
    const ws: StandardSchemaV1 = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: (value) => {
          const email = String((value as Record<string, unknown>).email ?? "");
          const result = email.includes("bad")
            ? { issues: [{ message: "Looks wrong", path: ["email"] }] }
            : { value };
          return new Promise((resolve) =>
            setTimeout(() => resolve(result), email.endsWith("1") ? 200 : 5),
          );
        },
      },
    };
    render(<Contact warningSchema={ws} />);
    await user.type(textbox("Email address"), "bad");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).not.toBeNull());
    // Showing, so changes re-check: "bad1" (slow, warned), then "" (fast, clean)
    await user.type(textbox("Email address"), "1");
    await user.clear(textbox("Email address"));
    await waitFor(() => expect(warningOf("Email address")).toBeNull());
    await new Promise((r) => setTimeout(r, 400));
    expect(warningOf("Email address")).toBeNull();
  });

  it("a form reset clears a field's own warn message", async () => {
    const user = userEvent.setup();
    render(<Contact />);
    await user.type(textbox("Email address"), "sam@gmial.com");
    await user.tab();
    await waitFor(() => expect(warningOf("Email address")).not.toBeNull());
    (screen.getByRole("form", { name: "Contact" }) as HTMLFormElement).reset();
    await waitFor(() => expect(warningOf("Email address")).toBeNull());
  });

  it("a disabled field's warnings aren't in details.warnings", async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(
      <Form.Root aria-label="Contact" onFormSubmit={onFormSubmit}>
        <Field.Root name="old" disabled warn={() => "Should not travel"}>
          <Field.Label>Old</Field.Label>
          <Input defaultValue="x" />
          <Field.Warning />
        </Field.Root>
        <Field.Root name="email" warn={checkDomain}>
          <Field.Label>Email address</Field.Label>
          <Input defaultValue="sam@gmial.com" />
          <Field.Warning />
        </Field.Root>
        <Form.Submit>Continue</Form.Submit>
      </Form.Root>,
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1));
    expect(onFormSubmit.mock.calls[0]![1].warnings).toEqual({
      email: ["Check the domain: did you mean gmail.com?"],
    });
  });

  it("GEO-955 still works: Field.Root warning + Field.Warning children show next to an error", () => {
    render(
      <Field.Root warning invalid>
        <Field.Label>Name</Field.Label>
        <Input />
        <Field.Error>Enter your name</Field.Error>
        <Field.Warning>Names over 35 characters may be cut short</Field.Warning>
      </Field.Root>,
    );
    expect(screen.getByText("Names over 35 characters may be cut short")).toBeInTheDocument();
    expect(screen.getByText("Enter your name")).toBeInTheDocument();
  });
});
