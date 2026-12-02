import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CopyButton, copyText, htmlToText, useCopyToClipboard } from "./CopyButton";
import { expectFunctionClassName, functionClassName } from "../../test-utils/function-class-name";
import { destroyAnnouncer } from "../../lib/announce";

const announcer = () => document.querySelector("[data-slot=announcer]");
// The tooltip popup itself: the shared announcer says "Copied" too
const tooltip = () => document.querySelector<HTMLElement>("[data-slot=tooltip-popup]")!;

function mockClipboard(writeText = vi.fn().mockResolvedValue(undefined), write?: unknown) {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText, ...(write ? { write } : {}) },
    configurable: true,
  });
  return writeText;
}

function mockFailure() {
  mockClipboard(vi.fn().mockRejectedValue(new Error("denied")));
  document.execCommand = vi.fn().mockReturnValue(false);
}

afterEach(() => {
  vi.restoreAllMocks();
  destroyAnnouncer();
});

describe("CopyButton", () => {
  it("icon-only: the tooltip is its name, with the context", () => {
    render(<CopyButton value="x" context="API key" />);
    const button = screen.getByRole("button", { name: /^Copy\s*API key$/ });
    expect(button).toHaveAttribute("data-slot", "copy-button");
    expect(button).toHaveAttribute("data-status", "idle");
  });

  it("copies value, then shows the check, holds 'Copied' and announces it", async () => {
    const writeText = mockClipboard();
    render(<CopyButton value="sk_live_123" context="API key" />);
    const button = screen.getByRole("button");
    await userEvent.click(button);
    expect(writeText).toHaveBeenCalledWith("sk_live_123");
    expect(button).toHaveAttribute("data-status", "copied");
    expect(button).toHaveClass("text-success");
    await waitFor(() => {
      expect(tooltip()).toHaveTextContent("Copied");
      expect(tooltip()).toBeVisible();
    });
    await waitFor(() => expect(announcer()).toHaveTextContent("Copied"));
  });

  it("getValue: sync, and async with a loading state", async () => {
    const writeText = mockClipboard();
    let resolve!: (v: string) => void;
    render(
      <>
        <CopyButton getValue={() => "sync"} context="a" />
        <CopyButton getValue={() => new Promise<string>((r) => (resolve = r))} context="b" />
      </>,
    );
    const [sync, async] = screen.getAllByRole("button");
    await userEvent.click(sync!);
    expect(writeText).toHaveBeenCalledWith("sync");
    await userEvent.click(async!);
    expect(async).toHaveAttribute("data-status", "loading");
    expect(async).toHaveAttribute("aria-busy", "true");
    await act(async () => resolve("fetched"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("fetched"));
    await waitFor(() => expect(async).toHaveAttribute("data-status", "copied"));
  });

  it("a failed fetch shows the failure", async () => {
    mockClipboard();
    render(<CopyButton getValue={() => Promise.reject(new Error("offline"))} context="key" />);
    await userEvent.click(screen.getByRole("button"));
    await waitFor(() =>
      expect(screen.getByRole("button")).toHaveAttribute("data-status", "failed"),
    );
  });

  it("target: an input's value, or an element's text (ref or id)", async () => {
    const writeText = mockClipboard();
    function Demo() {
      const ref = React.useRef<HTMLInputElement>(null);
      return (
        <>
          <input ref={ref} defaultValue="from-input" aria-label="Key" />
          <CopyButton target={ref} context="input" />
          <p id="para">from text</p>
          <CopyButton target="para" context="text" />
        </>
      );
    }
    render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: /input$/ }));
    expect(writeText).toHaveBeenCalledWith("from-input");
    await userEvent.click(screen.getByRole("button", { name: /text$/ }));
    expect(writeText).toHaveBeenCalledWith("from text");
  });

  it("a getValue that throws is a failed copy, not an uncaught error", async () => {
    const writeText = mockClipboard();
    render(
      <CopyButton
        context="key"
        getValue={() => {
          throw new Error("no value");
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveAttribute("data-status", "failed");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("a target that doesn't exist fails, with a dev warning, instead of copying nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const writeText = mockClipboard();
    render(<CopyButton target="nope" context="key" />);
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveAttribute("data-status", "failed");
    expect(writeText).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("doesn't match an element"));
  });

  it("failure: danger tooltip with the recovery hint, announced too", async () => {
    mockFailure();
    render(<CopyButton value="x" context="key" />);
    await userEvent.click(screen.getByRole("button"));
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-status", "failed");
    expect(button).toHaveClass("text-danger");
    await waitFor(() => {
      expect(tooltip()).toHaveTextContent("Copy failed");
      expect(tooltip()).toHaveTextContent(/Select the text and press (⌘C|Ctrl\+C)/);
    });
    await waitFor(() =>
      expect(announcer()).toHaveTextContent(/Copy failed\. Select the text and press/),
    );
  });

  it("copied is settled: a click doesn't copy again or re-announce, and it isn't disabled", async () => {
    const writeText = mockClipboard();
    render(<CopyButton value="v" context="key" />);
    const button = screen.getByRole("button");
    await userEvent.click(button);
    await waitFor(() => expect(announcer()).toHaveTextContent("Copied"));
    const announced = vi.spyOn(announcer()!, "textContent", "set");
    expect(button).toHaveAttribute("data-status", "copied");
    expect(button).toHaveClass("cursor-default", "hover:bg-transparent", "active:scale-100");
    expect(button).not.toBeDisabled();
    expect(button).not.toHaveAttribute("aria-disabled");
    await userEvent.click(button);
    await userEvent.keyboard("{Enter}");
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(announced).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button);
    expect(button).toHaveAccessibleName("Copied");
  });

  it("failed keeps its click: retrying is the recovery", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    mockClipboard(writeText);
    document.execCommand = vi.fn().mockReturnValue(false);
    render(<CopyButton value="v" context="key" />);
    const button = screen.getByRole("button");
    await userEvent.click(button);
    expect(button).toHaveAttribute("data-status", "failed");
    expect(button.className).not.toContain("cursor-default");
    await userEvent.click(button);
    expect(writeText).toHaveBeenCalledTimes(2);
  });

  it("timeout and onCopy", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockClipboard();
    const onCopy = vi.fn();
    render(<CopyButton value="v" context="c" timeout={500} onCopy={onCopy} />);
    await userEvent.click(screen.getByRole("button"));
    expect(onCopy).toHaveBeenCalledWith("v", true);
    expect(screen.getByRole("button")).toHaveAttribute("data-status", "copied");
    await act(async () => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("button")).toHaveAttribute("data-status", "idle");
    vi.useRealTimers();
  });

  it("Escape dismisses the held 'Copied' tooltip", async () => {
    mockClipboard();
    render(<CopyButton value="v" context="c" />);
    await userEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(tooltip()).toBeVisible());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(tooltip()).not.toBeVisible());
    // Still copied: only the tooltip was dismissed
    expect(screen.getByRole("button")).toHaveAttribute("data-status", "copied");
  });

  it("label: visible text is the name; no tooltip and no description until a failure", async () => {
    mockClipboard();
    render(<CopyButton value="v" label context="link" />);
    const button = screen.getByRole("button", { name: /^Copy\s*link$/ });
    expect(button).toHaveTextContent("Copy");
    expect(button).toHaveAccessibleDescription("");
    await userEvent.click(button);
    expect(button).toHaveTextContent("Copied");
    expect(button).toHaveAccessibleDescription("");
    const popup = document.querySelector<HTMLElement>("[data-slot=tooltip-popup]");
    if (popup) expect(popup).not.toBeVisible();
  });

  it("label: keeps the context in its name while loading", async () => {
    mockClipboard();
    render(<CopyButton label context="link" getValue={() => new Promise<string>(() => {})} />);
    await userEvent.click(screen.getByRole("button"));
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-status", "loading");
    expect(button).toHaveAccessibleName(/^Copy\s*link$/);
  });

  it("label: a failed copy shows the hint in a danger tooltip, and keeps focus", async () => {
    mockFailure();
    render(<CopyButton value="v" label context="link" />);
    const button = screen.getByRole("button");
    await userEvent.click(button);
    expect(button).toHaveTextContent("Copy failed");
    await waitFor(() => {
      expect(tooltip()).toBeVisible();
      expect(tooltip()).toHaveTextContent(/Select the text and press (⌘C|Ctrl\+C)/);
    });
    expect(button).toHaveAccessibleDescription(/Select the text and press/);
    // Same element: wrapping in the tooltip didn't remount the button
    expect(screen.getByRole("button")).toBe(button);
    expect(document.activeElement).toBe(button);
  });

  it("disabled and loading inherit Button's cursor and no-hover", async () => {
    render(
      <>
        <CopyButton value="v" context="a" disabled />
        <CopyButton context="b" getValue={() => new Promise<string>(() => {})} />
      </>,
    );
    const [disabled, loading] = screen.getAllByRole("button");
    expect(disabled).toHaveClass("cursor-not-allowed");
    expect(disabled!.className).not.toMatch(/(^|\s)hover:/);
    expect(disabled!.className).not.toContain("pointer-events-none");
    await userEvent.click(loading!);
    expect(loading).toHaveClass("cursor-progress");
    expect(loading!.className).not.toMatch(/(^|\s)hover:/);
  });

  it("HTML: a ClipboardItem with HTML and a plain-text fallback", async () => {
    const blobs: Record<string, string> = {};
    class FakeItem {
      constructor(public data: Record<string, Blob>) {}
    }
    vi.stubGlobal("ClipboardItem", FakeItem);
    const write = vi.fn(async (items: FakeItem[]) => {
      for (const [type, blob] of Object.entries(items[0]!.data)) blobs[type] = await blob.text();
    });
    const writeText = mockClipboard(vi.fn().mockResolvedValue(undefined), write);
    render(<CopyButton value="<b>Bold</b> text" format="text/html" context="snippet" />);
    await userEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(write).toHaveBeenCalled());
    expect(blobs["text/html"]).toBe("<b>Bold</b> text");
    expect(blobs["text/plain"]).toBe("Bold text");
    expect(writeText).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("HTML falls back to plain text where ClipboardItem is missing", async () => {
    vi.stubGlobal("ClipboardItem", undefined);
    const writeText = mockClipboard();
    expect(await copyText("<i>Hi</i>", "text/html")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("Hi");
    expect(htmlToText("<p>a <b>b</b></p>")).toBe("a b");
    vi.unstubAllGlobals();
  });

  it("icons, labels, size and variant", async () => {
    mockClipboard();
    render(
      <CopyButton
        value="v"
        context="c"
        size="lg"
        variant="outline"
        icons={{ copy: <svg data-testid="mine" /> }}
        labels={{ copy: "Copïo" }}
      />,
    );
    const button = screen.getByRole("button", { name: /^Copïo\s*c$/ });
    expect(screen.getByTestId("mine")).toBeInTheDocument();
    expect(button).toHaveAttribute("data-variant", "outline");
    expect(button).toHaveClass("size-[var(--sp-control-height-lg)]");
  });

  it("disabled doesn't copy", async () => {
    const writeText = mockClipboard();
    render(<CopyButton value="v" context="c" disabled />);
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(writeText).not.toHaveBeenCalled();
  });

  it("warns once when an icon-only button doesn't say what it copies", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<CopyButton value="v" />);
    rerender(<CopyButton value="w" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("say what it copies");
  });

  it("forwards ref, and a consumer slot wins", () => {
    let node: HTMLButtonElement | null = null;
    render(<CopyButton value="v" context="c" ref={(n) => void (node = n)} data-slot="my-copy" />);
    expect(node).toBe(screen.getByRole("button"));
    expect(node!).toHaveAttribute("data-slot", "my-copy");
  });

  it("the hook is public for your own UI", async () => {
    const writeText = mockClipboard();
    function Mine() {
      const { copy, status } = useCopyToClipboard();
      return (
        <button type="button" onClick={() => copy("hook")}>
          {status}
        </button>
      );
    }
    render(<Mine />);
    await userEvent.click(screen.getByRole("button"));
    expect(writeText).toHaveBeenCalledWith("hook");
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("copied"));
  });

  it("renders on the server, and is a client module", () => {
    expect(renderToString(<CopyButton value="v" context="c" />)).toContain(
      'data-slot="copy-button"',
    );
    const source = readFileSync(join(__dirname, "CopyButton.tsx"), "utf8");
    expect(source.startsWith('"use client"')).toBe(true);
  });
});

describe("CopyButton function className (GEO-958)", () => {
  it("called with Button's state, result applied next to Southpaw's classes", () => {
    const fn = functionClassName<{ disabled: boolean }>();
    render(<CopyButton value="x" label variant="ghost" className={fn} />);
    expectFunctionClassName(screen.getByRole("button", { name: /Copy/ }), fn, {
      base: "text-fg-muted",
      state: { disabled: false },
    });
  });
});
