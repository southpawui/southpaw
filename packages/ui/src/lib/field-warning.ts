"use client";

import * as React from "react";

/**
 * Whether the nearest Field.Root has `warning` (GEO-955): a non-blocking state, separate from
 * invalid. Field.Root provides it (off while the Field is disabled); controls read it with
 * `useFieldWarning`. A client module because it's a context (GEO-972).
 */
export const FieldWarningContext = React.createContext(false);

/**
 * Resolve a control's warning state: its own `warning` prop wins over the Field's (Ant's model),
 * and a disabled or read-only control never shows one (Carbon). Invalid is handled by each
 * control's own classes, which outrank the warning border.
 */
export function useFieldWarning(
  prop: boolean | undefined,
  { disabled, readOnly }: { disabled?: boolean; readOnly?: boolean } = {},
): boolean {
  const fromField = React.useContext(FieldWarningContext);
  if (disabled || readOnly) return false;
  return prop ?? fromField;
}

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/**
 * For compound controls whose Root sits outside the Field (Combobox, Autocomplete:
 * `<Root><Field.Root warning> <Input/> …`), as `useReportControlSize` does for size. The part
 * inside the Field reports the warning it sees and the Root uses it ahead of its own context.
 */
export function useReportFieldWarning(report?: (warning: boolean) => void) {
  const local = React.useContext(FieldWarningContext);
  useIsoLayoutEffect(() => {
    report?.(local);
  }, [report, local]);
}
