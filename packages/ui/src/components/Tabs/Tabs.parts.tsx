"use client";

import * as React from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
// Aliased: Tabs has its own `Indicator` part (the active-tab bar)
import { Indicator as CountIndicator, type IndicatorProps } from "../Indicator/Indicator";
import { Skeleton } from "../Skeleton/Skeleton";

/** Loading state for every count in a List (GEO-976, Primer `loadingCounters`) */
interface TabsCountContextValue {
  loading: boolean;
  label: string;
}
const TabsCountContext = React.createContext<TabsCountContextValue>({
  loading: false,
  label: "loading",
});

/* ============================================================
 * Root
 * ============================================================ */

const Root = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseTabs.Root>>(
  ({ className, orientation, ...props }, ref) => (
    <BaseTabs.Root
      ref={ref}
      data-slot="tabs"
      orientation={orientation}
      className={mergeClassName(
        cn("flex", orientation === "vertical" ? "flex-row" : "flex-col"),
        className,
      )}
      {...props}
    />
  ),
);
Root.displayName = "Tabs.Root";

/* ============================================================
 * List
 * ============================================================ */

export interface TabsListProps extends React.ComponentProps<typeof BaseTabs.List> {
  /**
   * Show a placeholder pill in place of every tab's `count` while the counts load, so the tabs
   * don't shift when they arrive (Primer `loadingCounters`). The tab's name says "(loading)".
   */
  loadingCounts?: boolean;
  /** The hidden text for a loading count, for translation. Default "loading". */
  loadingCountsLabel?: string;
}

const List = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, loadingCounts = false, loadingCountsLabel = "loading", ...props }, ref) => (
    <TabsCountContext.Provider value={{ loading: loadingCounts, label: loadingCountsLabel }}>
      <BaseTabs.List
        ref={ref}
        data-slot="tabs-list"
        className={mergeClassName(
          cn(
            "relative inline-flex items-center",
            // Horizontal: bottom border, scrollable
            "[[data-orientation=horizontal]_&]:border-border-default [[data-orientation=horizontal]_&]:scrollbar-none [[data-orientation=horizontal]_&]:overflow-x-auto [[data-orientation=horizontal]_&]:border-b",
            // Vertical: right border, column layout
            "[[data-orientation=vertical]_&]:border-border-default [[data-orientation=vertical]_&]:flex-col [[data-orientation=vertical]_&]:border-r",
          ),
          className,
        )}
        {...props}
      />
    </TabsCountContext.Provider>
  ),
);
List.displayName = "Tabs.List";

/* ============================================================
 * Tab
 * ============================================================ */

export interface TabsTabProps extends React.ComponentProps<typeof BaseTabs.Tab> {
  /**
   * A count after the label, such as "Inbox 12" (GEO-976). It's Indicator's inline form: the
   * visible pill is hidden from screen readers and the tab's name says "Inbox (12)". Capped at
   * 99+, locale-formatted, hidden at 0. A neutral pill, the same when the tab is active, muted
   * when it's disabled.
   */
  count?: number;
  /**
   * Anything else Indicator takes, e.g. `label={(n) => \`${n} unread\`}` (read instead of the
   * number), `max`, `format="compact"`, `showZero` or `tone`.
   */
  countProps?: Omit<IndicatorProps, "count" | "children">;
}

const Tab = React.forwardRef<HTMLButtonElement, TabsTabProps>(
  ({ className, count, countProps, children, ...props }, ref) => {
    const counts = React.useContext(TabsCountContext);
    const hasCount = count !== undefined;
    return (
      <BaseTabs.Tab
        ref={ref}
        data-slot="tabs-tab"
        className={mergeClassName(
          cn(
            // Base
            "text-fg-muted inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 px-4 py-2 text-sm font-medium",
            // Transition
            "transition-colors duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
            // Hover (not while disabled: no hover on something that can't be pressed)
            "not-data-[disabled]:hover:text-fg-default",
            // Focus
            "focus-visible:sp-focus-ring",
            // Selected: accent and a weight change. Base UI 1.9 marks the selected tab
            // with data-active (not data-selected).
            "data-[active]:text-accent data-[active]:font-semibold",
            // Disabled: a not-allowed cursor. It used to be pointer-events: none, which left
            // the computed cursor at pointer and showed whatever was underneath (as Button,
            // GEO-978). Base UI's disabled tab can't be selected; hover is removed above.
            "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-[var(--sp-state-disabled-opacity)]",
          ),
          className,
        )}
        {...props}
      >
        {children}
        {hasCount &&
          (counts.loading ? (
            <span data-slot="tabs-count-loading" className="inline-flex items-center">
              <Skeleton
                shape="rounded"
                width="1.5rem"
                height="1.25rem"
                // A pill like the count's. No pulse at all under reduced motion (GEO-976 4a);
                // Skeleton's own default there is a slow pulse.
                className="rounded-full motion-reduce:[animation:none]"
              />
              {/* Joins the tab's name: "Inbox (loading)" (Primer has no text here) */}
              <span className="sr-only">{` (${counts.label})`}</span>
            </span>
          ) : (
            <CountIndicator
              count={count}
              tone="neutral"
              disabled={Boolean(props.disabled)}
              {...countProps}
            />
          ))}
      </BaseTabs.Tab>
    );
  },
);
Tab.displayName = "Tabs.Tab";

/* ============================================================
 * Panel
 * ============================================================ */

const Panel = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseTabs.Panel>>(
  ({ className, ...props }, ref) => (
    <BaseTabs.Panel
      ref={ref}
      data-slot="tabs-panel"
      className={mergeClassName(
        cn(
          "text-fg-default focus-visible:sp-focus-ring",
          "[[data-orientation=horizontal]_&]:mt-4",
          "[[data-orientation=vertical]_&]:ml-4",
        ),
        className,
      )}
      {...props}
    />
  ),
);
Panel.displayName = "Tabs.Panel";

/* ============================================================
 * Indicator (animated bar following selected tab)
 * ============================================================ */

const Indicator = React.forwardRef<
  HTMLSpanElement,
  React.ComponentProps<typeof BaseTabs.Indicator>
>(({ className, ...props }, ref) => (
  <BaseTabs.Indicator
    ref={ref}
    data-slot="tabs-indicator"
    className={mergeClassName(
      cn(
        "bg-accent absolute",
        // Horizontal: bottom bar, sized by CSS vars from Base UI
        "[[data-orientation=horizontal]_&]:-bottom-px [[data-orientation=horizontal]_&]:h-[2px]",
        "[[data-orientation=horizontal]_&]:left-[var(--active-tab-left)] [[data-orientation=horizontal]_&]:w-[var(--active-tab-width)]",
        // Vertical: right bar, sized by CSS vars from Base UI
        "[[data-orientation=vertical]_&]:-right-px [[data-orientation=vertical]_&]:w-[2px]",
        "[[data-orientation=vertical]_&]:top-[var(--active-tab-top)] [[data-orientation=vertical]_&]:h-[var(--active-tab-height)]",
        // Transition
        "transition-all duration-[var(--sp-duration-normal)] ease-[var(--sp-easing-default)]",
      ),
      className,
    )}
    {...props}
  />
));
Indicator.displayName = "Tabs.Indicator";

/* ============================================================
 * Compound export
 * ============================================================ */

// Parts for the server-safe namespace in ./Tabs (GEO-972). One named export
// each: a Server Component can't read properties off a client module.
export {
  Root as TabsRoot,
  List as TabsList,
  Tab as TabsTab,
  Panel as TabsPanel,
  Indicator as TabsIndicator,
};
