"use client";

import * as React from "react";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import { mergeRefs } from "../../lib/merge-refs";
import { useFormResetKey } from "../../lib/use-form-reset";
import { useFieldWarning } from "../../lib/field-warning";
import { useLabelableId } from "@base-ui/react/internals/labelable-provider";

/* ============================================================
 * Root
 * ============================================================ */

const Root = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseRadioGroup>>(
  ({ className, ...props }, ref) => {
    // GEO-994: the group is the Field's control and Base UI names it with `aria-labelledby`, so
    // it registers a `null` control id (as Base UI's CheckboxGroup does). Field.Label then has
    // no `for` pointing at an id nothing has, and renders as a non-`<label>`.
    useLabelableId({ id: null });
    // GEO-979: remount on a form reset, so the control returns to its default (Base UI keeps
    // its value in state, which a native reset doesn't touch).
    const [resetKey, setResetElement] = useFormResetKey<HTMLDivElement>({ form: props.form });
    const mergedRef = React.useMemo(() => mergeRefs(ref, setResetElement), [ref, setResetElement]);
    return (
      <BaseRadioGroup
        key={resetKey}
        ref={mergedRef}
        data-slot="radio-group"
        className={mergeClassName(cn("flex flex-col gap-[var(--sp-control-gap)]"), className)}
        {...props}
      />
    );
  },
);
Root.displayName = "RadioGroup.Root";

/* ============================================================
 * Item
 * ============================================================ */

export interface RadioGroupItemProps extends React.ComponentProps<typeof BaseRadio.Root> {
  /** Show valid/success state — green border when checked */
  valid?: boolean;
  /**
   * Amber border for a warning that doesn't block (GEO-955). Defaults to the Field.Root's
   * `warning`; this prop wins. It outranks `valid`, invalid outranks it, and a disabled or
   * read-only control shows none. The message is Field.Warning.
   */
  warning?: boolean;
}

const Item = React.forwardRef<HTMLButtonElement, RadioGroupItemProps>(
  ({ className, valid: validProp, warning: warningProp, children, ...props }, ref) => {
    const warning = useFieldWarning(warningProp, {
      disabled: Boolean(props.disabled),
      readOnly: Boolean(props.readOnly),
    });
    // Warning outranks valid
    const valid = validProp && !warning;
    return (
      <BaseRadio.Root
        ref={ref}
        data-slot="radio-item"
        data-warning={warning ? "" : undefined}
        className={mergeClassName(
          cn(
            // Base — fixed size, circular
            "inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full",
            // Border
            "border-border-control border-2",
            // Transition
            "transition-[border-color,box-shadow] duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
            // Hover
            "hover:border-fg-muted",
            // Focus
            "focus-visible:sp-focus-ring",
            // Checked — uses accent
            "data-[checked]:border-accent",
            // Invalid (from Field context)
            "data-[invalid]:!border-danger",
            // Valid
            valid && "data-[checked]:!border-success",
            // Warning (GEO-955): amber border; invalid outranks it; a disabled group clears it
            warning && "!border-warning data-[disabled]:!border-border-control",
            // Disabled
            "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-[var(--sp-state-disabled-opacity)]",
          ),
          className,
        )}
        {...props}
      >
        {children ?? <Indicator />}
      </BaseRadio.Root>
    );
  },
);
Item.displayName = "RadioGroup.Item";

/* ============================================================
 * Indicator
 * ============================================================ */

const Indicator = React.forwardRef<
  HTMLSpanElement,
  React.ComponentProps<typeof BaseRadio.Indicator>
>(({ className, ...props }, ref) => (
  <BaseRadio.Indicator
    ref={ref}
    data-slot="radio-indicator"
    className={mergeClassName(
      cn("bg-accent h-2.5 w-2.5 rounded-full data-[unchecked]:hidden"),
      className,
    )}
    {...props}
  />
));
Indicator.displayName = "RadioGroup.Indicator";

/* ============================================================
 * Compound export
 * ============================================================ */

// Parts for the server-safe namespace in ./RadioGroup (GEO-972). One named export
// each: a Server Component can't read properties off a client module.
export { Root as RadioGroupRoot, Item as RadioGroupItem, Indicator as RadioGroupIndicator };
