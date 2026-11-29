"use client";

import * as React from "react";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import { mergeRefs } from "../../lib/merge-refs";
import { FormResetOwner, useFormResetKey } from "../../lib/use-form-reset";

/* ============================================================
 * Root
 * ============================================================ */

const Root = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseCheckboxGroup>>(
  ({ className, render, children, ...props }, ref) => {
    // GEO-979: the group owns its checkboxes' state, so the group remounts on a form reset
    // (back to its defaultValue) and its Checkboxes skip their own reset (FormResetOwner),
    // so they don't remount twice.
    const [resetKey, setResetElement] = useFormResetKey<HTMLDivElement>();
    const mergedRef = React.useMemo(() => mergeRefs(ref, setResetElement), [ref, setResetElement]);
    return (
      <BaseCheckboxGroup
        key={resetKey}
        ref={mergedRef}
        data-slot="checkbox-group"
        className={mergeClassName(cn("flex flex-col gap-[var(--sp-control-gap)]"), className)}
        // Base UI's CheckboxGroup (unlike RadioGroup) doesn't expose aria-disabled, so a disabled
        // group — set directly, from Field.Root, or from an ancestor Fieldset — wasn't announced
        // as disabled, and its (dimmed) group label failed axe contrast.
        render={
          render ??
          ((renderProps, state) => (
            <div {...renderProps} aria-disabled={state.disabled || undefined} />
          ))
        }
        {...props}
      >
        <FormResetOwner>{children}</FormResetOwner>
      </BaseCheckboxGroup>
    );
  },
);
Root.displayName = "CheckboxGroup.Root";

/* ============================================================
 * Compound export
 * ============================================================ */

// Parts for the server-safe namespace in ./CheckboxGroup (GEO-972). One named export
// each: a Server Component can't read properties off a client module.
export { Root as CheckboxGroupRoot };
