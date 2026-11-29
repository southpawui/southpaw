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
