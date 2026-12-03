import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Tabs } from "./Tabs";

describe("Tabs", () => {
  it("renders Root with data-slot", () => {
    render(
      <Tabs.Root data-testid="tabs" defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByTestId("tabs")).toHaveAttribute("data-slot", "tabs");
  });

  it("renders horizontal by default", () => {
    render(
      <Tabs.Root data-testid="tabs" defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByTestId("tabs").className).toContain("flex-col");
  });

  it("renders vertical orientation", () => {
    render(
      <Tabs.Root data-testid="tabs" defaultValue="a" orientation="vertical">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByTestId("tabs").className).toContain("flex-row");
  });

  it("renders List with data-slot", () => {
    render(
      <Tabs.Root defaultValue="a">
        <Tabs.List data-testid="list">
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByTestId("list")).toHaveAttribute("data-slot", "tabs-list");
  });

  it("renders Tab with data-slot", () => {
    render(
      <Tabs.Root defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">Tab A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByText("Tab A")).toHaveAttribute("data-slot", "tabs-tab");
  });

  it("renders Panel with data-slot", () => {
    render(
      <Tabs.Root defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a" data-testid="panel">
          Content
        </Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByTestId("panel")).toHaveAttribute("data-slot", "tabs-panel");
  });

  it("renders disabled tab", () => {
    render(
      <Tabs.Root defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab value="b" disabled>
            B
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByText("B")).toHaveAttribute("data-disabled", "");
  });

  it("applies custom className", () => {
    render(
      <Tabs.Root data-testid="tabs" defaultValue="a" className="test-class">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    expect(screen.getByTestId("tabs").className).toContain("test-class");
  });

  it("styles the selected tab via Base UI's data-active attribute", () => {
    render(
      <Tabs.Root defaultValue="b">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab value="b">B</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="b">Content</Tabs.Panel>
      </Tabs.Root>,
    );
    const selected = screen.getByRole("tab", { name: "B" });
    // Base UI 1.9 marks the selected tab with data-active; the styles must key off it
    expect(selected).toHaveAttribute("aria-selected", "true");
    expect(selected).toHaveAttribute("data-active");
    expect(screen.getByRole("tab", { name: "A" })).not.toHaveAttribute("data-active");
    expect(selected.className).toContain("data-[active]:text-accent");
    expect(selected.className).not.toContain("data-[selected]");
  });
});

/* ============================================================
 * Count on a tab (GEO-976)
 * ============================================================ */
describe("Tabs.Tab count", () => {
  // jsdom drops the space before "(" when it joins the label and the count (both are flex
  // items); Chromium's accessibility tree reads "Inbox (12)", checked in the LOG. So these
  // names allow either.
  const named = (label: string, extra?: string) =>
    new RegExp(
      `^${label}${extra === undefined ? "" : ` ?\\(${extra.replace(/[()]/g, "\\$&")}\\)`}$`,
    );
  function Inbox(props: {
    count?: number;
    countProps?: React.ComponentProps<typeof Tabs.Tab>["countProps"];
    disabled?: boolean;
    loadingCounts?: boolean;
    loadingCountsLabel?: string;
  }) {
    const { loadingCounts, loadingCountsLabel, ...tab } = props;
    return (
      <Tabs.Root defaultValue="inbox">
        <Tabs.List loadingCounts={loadingCounts} loadingCountsLabel={loadingCountsLabel}>
          <Tabs.Tab value="inbox" {...tab}>
            Inbox
          </Tabs.Tab>
          <Tabs.Tab value="sent" count={3}>
            Sent
          </Tabs.Tab>
        </Tabs.List>
      </Tabs.Root>
    );
  }

  it("joins the tab's name; the visible pill is hidden from screen readers", () => {
    render(<Inbox count={12} />);
    const tab = screen.getByRole("tab", { name: named("Inbox", "12") });
    const pill = tab.querySelector("[data-slot='indicator-badge']")!;
    expect(pill).toHaveTextContent("12");
    expect(pill).toHaveAttribute("aria-hidden", "true");
  });

  it("countProps.label is read instead of the number", () => {
    render(<Inbox count={12} countProps={{ label: (n) => `${n} unread` }} />);
    expect(screen.getByRole("tab", { name: named("Inbox", "12 unread") })).toBeInTheDocument();
  });

  it("caps the visible count at 99+, but reads the real number", () => {
    render(<Inbox count={120} />);
    const tab = screen.getByRole("tab", { name: named("Inbox", "120") });
    expect(tab.querySelector("[data-slot='indicator-badge']")).toHaveTextContent("99+");
  });

  it("is hidden at 0 by default; showZero shows it", () => {
    const { unmount } = render(<Inbox count={0} />);
    expect(screen.getByRole("tab", { name: named("Inbox") })).toBeInTheDocument();
    unmount();
    render(<Inbox count={0} countProps={{ showZero: true }} />);
    expect(screen.getByRole("tab", { name: named("Inbox", "0") })).toBeInTheDocument();
  });

  it("is the same neutral pill on the active and inactive tabs", () => {
    render(<Inbox count={12} />);
    const active = screen.getByRole("tab", { name: named("Inbox", "12") });
    const inactive = screen.getByRole("tab", { name: named("Sent", "3") });
    expect(active).toHaveAttribute("aria-selected", "true");
    const cls = (t: HTMLElement) => t.querySelector("[data-slot='indicator-badge']")!.className;
    expect(cls(active)).toBe(cls(inactive));
  });

  it("is muted on a disabled tab", () => {
    render(<Inbox count={12} disabled />);
    const tab = screen.getByRole("tab", { name: named("Inbox", "12") });
    expect(tab.querySelector("[data-slot='indicator']")).toHaveAttribute("data-disabled");
  });

  it("loadingCounts: a placeholder pill and '(loading)' in the name, translatable", () => {
    const { unmount } = render(<Inbox count={12} loadingCounts />);
    const tab = screen.getByRole("tab", { name: named("Inbox", "loading") });
    expect(tab.querySelector("[data-slot='tabs-count-loading']")).toBeInTheDocument();
    expect(tab.querySelector("[data-slot='indicator']")).toBeNull();
    // No pulse under reduced motion (decision 4a)
    expect(tab.querySelector("[data-slot='skeleton']")!.className).toContain(
      "motion-reduce:[animation:none]",
    );
    unmount();
    render(<Inbox count={12} loadingCounts loadingCountsLabel="yn llwytho" />);
    expect(screen.getByRole("tab", { name: named("Inbox", "yn llwytho") })).toBeInTheDocument();
  });

  it("loadingCounts leaves tabs without a count alone", () => {
    render(<Inbox loadingCounts />);
    expect(screen.getByRole("tab", { name: named("Inbox") })).toBeInTheDocument();
  });
});

describe("Tabs.Tab disabled cursor (GEO-976 6a)", () => {
  it("not-allowed and no hover, not pointer-events: none", () => {
    render(
      <Tabs.Root defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab value="b" disabled>
            B
          </Tabs.Tab>
        </Tabs.List>
      </Tabs.Root>,
    );
    const tab = screen.getByRole("tab", { name: "B" });
    expect(tab.className).toContain("data-[disabled]:cursor-not-allowed");
    expect(tab.className).not.toContain("pointer-events-none");
    expect(tab.className).toContain("not-data-[disabled]:hover:text-fg-default");
    expect(tab.className).not.toMatch(/(^|\s)hover:text-fg-default/);
  });
});
