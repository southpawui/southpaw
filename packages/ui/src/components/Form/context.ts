"use client";

import * as React from "react";

/* ============================================================
 * Form contexts (GEO-935)
 *
 * In their own file so Field and ErrorSummary can read them without
 * importing Form (no cycle), and so the server-safe Form.tsx stays free of
 * React state.
 * ============================================================ */

export type FormNecessity = "optional" | "required" | "none";

export interface FormNecessityLabels {
  /** After an optional field's label (GOV.UK). */
  optional: string;
  /** After a required field's label, when `necessity="required"`. */
  required: string;
}

export const defaultFormNecessityLabels: FormNecessityLabels = {
  optional: "(optional)",
  required: "(required)",
};

/** Defaults a Form passes to the Fields inside it. Outside a Form, Field keeps its own. */
export interface FormFieldDefaults {
  /**
   * How labels mark necessity:
   * - `optional` (default): "(optional)" after optional fields, no asterisks (GOV.UK);
   * - `required`: "(required)" after required fields, for forms where most are optional;
   * - `none`: no marking.
   */
  necessity: FormNecessity;
  labels: FormNecessityLabels;
  /** Field.Root's default orientation. A Field's own prop wins. */
  orientation?: "vertical" | "horizontal";
}

export const FormFieldContext = React.createContext<FormFieldDefaults | null>(null);

/**
 * An ErrorSummary placed inside a Form registers here, so the Form doesn't render
 * its built-in one as well. Returns the unregister function.
 */
export const FormSummaryRegistryContext = React.createContext<(() => () => void) | null>(null);

/* ============================================================
 * Validation warnings (GEO-999)
 * ============================================================ */

/** What a Field's `warn` returns: a message, several, or nothing. */
export type FieldWarnResult = string | string[] | null | undefined;

/** Warnings by field name. Never block submit; shown by Field.Warning. `null` means none. */
export type FormWarnings = Record<string, FieldWarnResult>;

/** Normalises a warn result or a `warnings` entry to a list (empty strings dropped). */
export function toMessages(value: FieldWarnResult): string[] {
  if (value == null) return [];
  return (Array.isArray(value) ? value : [value]).filter((m) => typeof m === "string" && m !== "");
}

export interface FormWarningsContextValue {
  /** Warnings the Form holds by name: the `warnings` prop and `warningSchema` issues. */
  byName: Record<string, string[]>;
  /**
   * A Field with `warn` registers its runner, so a submit can pass every field's warnings in
   * `details.warnings`. Returns the unregister function.
   */
  register: (key: symbol, entry: { name: string | undefined; run: () => string[] }) => () => void;
  /** A Field was left (blur) or changed while it shows a warning: re-check `warningSchema`. */
  fieldEvent: (name: string | undefined, kind: "blur" | "change") => void;
}

export const FormWarningsContext = React.createContext<FormWarningsContextValue | null>(null);
