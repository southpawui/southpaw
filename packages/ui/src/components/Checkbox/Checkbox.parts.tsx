"use client";

import * as React from "react";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "@phosphor-icons/react";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import { mergeRefs } from "../../lib/merge-refs";
import { useFormResetKey } from "../../lib/use-form-reset";
import { useFieldWarning } from "../../lib/field-warning";

/* ============================================================
 * Root
 * ============================================================ */

export interface CheckboxProps extends React.ComponentProps<typeof BaseCheckbox.Root> {
  /** Show valid/success state — green border when checked */
  valid?: boolean;
  /**
   * Amber border for a warning that doesn't block (GEO-955). Defaults to the Field.Root's
   * `warning`; this prop wins. It outranks `valid`, invalid outranks it, and a disabled or
   * read-only control shows none. The message is Field.Warning.
   */
  warning?: boolean;
}

const Root = React.forwardRef<HTMLButtonElement, CheckboxProps>(
  ({ className, valid: validProp, warning: warningProp, children, ...props }, ref) => {
    const warning = useFieldWarning(warningProp, {
      disabled: Boolean(props.disabled),
      readOnly: Boolean(props.readOnly),
    });
    // Warning outranks valid
    const valid = validProp && !warning;
    // GEO-979: remount on a form reset, so the control returns to its default (Base UI keeps
    // its value in state, which a native reset doesn't touch).
    const [resetKey, setResetElement] = useFormResetKey<HTMLButtonElement>({ form: props.form });
    const mergedRef = React.useMemo(() => mergeRefs(ref, setResetElement), [ref, setResetElement]);
    return (
      <BaseCheckbox.Root
        key={resetKey}
        ref={mergedRef}
        data-slot="checkbox"
        data-warning={warning ? "" : undefined}
        className={mergeClassName(
          cn(
            // Base — fixed size
            "inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px]",
            // Border
            "border-border-control border-2",
            // Transition
            "transition-[background-color,border-color,box-shadow] duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
            // Hover
            "hover:border-fg-muted",
            // Focus
            "focus-visible:sp-focus-ring",
            // Checked / Indeterminate — uses accent
            "data-[checked]:border-accent data-[checked]:bg-accent",
            "data-[indeterminate]:border-accent data-[indeterminate]:bg-accent",
            // Invalid (from Field context)
            "data-[invalid]:!border-danger",
            // Valid
            valid && "data-[checked]:!border-success data-[checked]:!bg-success",
            // Warning (GEO-955): an amber border, checked or not (the fill stays accent: an
            // amber fill would put the white check on light amber in dark mode). Invalid's
            // data-[invalid] variant outranks it; disabled by a group clears it.
            warning && "!border-warning data-[disabled]:!border-border-control",
            // Disabled
            "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-[var(--sp-state-disabled-opacity)]",
          ),
          className,
        )}
        {...props}
      >
        {children ?? <Indicator />}
      </BaseCheckbox.Root>
    );
  },
);
Root.displayName = "Checkbox.Root";

/* ============================================================
 * Indicator
 * ============================================================ */

const Indicator = React.forwardRef<
  HTMLSpanElement,
  React.ComponentProps<typeof BaseCheckbox.Indicator>
>(({ className, children, ...props }, ref) => (
  <BaseCheckbox.Indicator
    ref={ref}
    data-slot="checkbox-indicator"
    className={mergeClassName(cn("text-fg-on-brand flex items-center justify-center"), className)}
    {...props}
  >
    {children ?? <CheckOrMinus />}
  </BaseCheckbox.Indicator>
));
Indicator.displayName = "Checkbox.Indicator";

/**
 * Renders Check for checked state, Minus for indeterminate.
 * Uses CSS to show/hide based on parent data attributes.
 */
function CheckOrMinus() {
  return (
    <>
      <Check weight="bold" className="hidden h-3 w-3 [[data-checked]_&]:block" aria-hidden="true" />
      <Minus
        weight="bold"
        className="hidden h-3 w-3 [[data-indeterminate]_&]:block"
        aria-hidden="true"
      />
    </>
  );
}

/* ============================================================
 * Compound export
 * ============================================================ */

// Parts for the server-safe namespace in ./Checkbox (GEO-972). One named export
// each: a Server Component can't read properties off a client module.
export { Root as CheckboxRoot, Indicator as CheckboxIndicator };
