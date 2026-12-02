"use client";

import * as React from "react";
import { ControlSizeProvider, type ControlSize } from "../../lib/control-size";

export type { ControlSize };

export interface SizeProviderProps {
  /** The default size for every sized control inside: sm, md or lg. */
  size: ControlSize;
  children?: React.ReactNode;
}

/**
 * Sets a default `size` for every sized control inside it (GEO-989): Input, Select, Textarea,
 * NumberField, Combobox, Autocomplete, OTPField, Slider, Button and Toggle. Wrap an app, a page
 * or a panel (Ant's ConfigProvider `componentSize`, Mantine's theme defaults).
 *
 * It renders no element. The nearest sized container wins, so a Form.Root, Field.Root or
 * ButtonGroup with its own `size` overrides it, and a control's own `size` overrides everything.
 * Size is separate from density (`data-density`), which sets how tall each size is.
 */
export function SizeProvider({ size, children }: SizeProviderProps) {
  return <ControlSizeProvider size={size}>{children}</ControlSizeProvider>;
}
SizeProvider.displayName = "SizeProvider";
