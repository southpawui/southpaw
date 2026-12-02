"use client";

import * as React from "react";

/**
 * Control size shared by form controls (GEO-954). It maps to the density-aware
 * `--sp-control-height-sm / (md) / -lg` tokens.
 */
export type ControlSize = "sm" | "md" | "lg";

/**
 * The size default from the nearest container that set one: Form.Root, Field.Root or a
 * ButtonGroup (Ant's SizeContext, MUI's FormControl `size`, Spectrum's `<Form size>`).
 * The nearest wins, so a sized ButtonGroup inside a sized Form keeps its Input in line with its
 * Buttons (George, 2026-11-29: precedence a). A client module because it's a context (GEO-972):
 * the guard in use-client.test.ts checks the directive.
 */
export const ControlSizeContext = React.createContext<ControlSize | undefined>(undefined);

/** Resolve a control's size: its own prop, then the nearest sized container, then "md". */
export function useControlSize(prop?: ControlSize): ControlSize {
  const inherited = React.useContext(ControlSizeContext);
  return prop ?? inherited ?? "md";
}

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/**
 * For compound controls whose Root sits outside the Field (Combobox, Autocomplete: `<Root>
 * <Field.Root size="sm"> <Input/> …`). The part inside the Field reports the size it sees, and
 * the Root uses it ahead of what the Root itself inherited, so the portalled list matches the
 * input. Nearest still wins: a Field between the Root and the input is nearer than anything
 * above the Root.
 */
export function useReportControlSize(report?: (size: ControlSize | undefined) => void) {
  const local = React.useContext(ControlSizeContext);
  useIsoLayoutEffect(() => {
    report?.(local);
  }, [report, local]);
}

/**
 * For containers. With a `size`, it becomes the default for every control inside; without one,
 * the container passes on whatever it inherited.
 */
export function ControlSizeProvider({
  size,
  children,
}: {
  size?: ControlSize;
  children?: React.ReactNode;
}) {
  const inherited = React.useContext(ControlSizeContext);
  return (
    <ControlSizeContext.Provider value={size ?? inherited}>{children}</ControlSizeContext.Provider>
  );
}
