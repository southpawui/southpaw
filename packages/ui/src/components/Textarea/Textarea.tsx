"use client";

import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { CheckIcon } from "@phosphor-icons/react";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import { useControlSize, type ControlSize } from "../../lib/control-size";

const heightVar: Record<ControlSize, string> = {
  sm: "[--sp-textarea-height:var(--sp-control-height-sm)]",
  md: "[--sp-textarea-height:var(--sp-control-height)]",
  lg: "[--sp-textarea-height:var(--sp-control-height-lg)]",
};

/* ============================================================
 * Textarea
 * ============================================================ */

export interface TextareaProps extends React.ComponentPropsWithRef<"textarea"> {
  /** Auto-resize to fit content. Uses CSS field-sizing: content. */
  autosize?: boolean;
  /** CSS resize behavior. Default: "vertical". Ignored when autosize is true. */
  resize?: "none" | "vertical" | "horizontal" | "both";
  /** Show valid/success state — green border + checkmark */
  valid?: boolean;
  /**
   * Text size and padding, matching Input of the same size (GEO-991). Height still comes from
   * `rows` / `autosize`; one row is as tall as an Input. Defaults to the size of the nearest
   * Form.Root, Field.Root, ButtonGroup or SizeProvider that sets one, then "md".
   */
  size?: ControlSize;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, autosize, resize = "vertical", valid, rows, size: sizeProp, ...props }, ref) => {
    const size = useControlSize(sizeProp);
    return (
      <div
        data-slot="textarea-group"
        data-size={size}
        className={mergeClassName(
          cn(
            "relative flex",
            heightVar[size],
            // Text follows Input: text-sm, text-base at lg. On the group, so the valid icon's
            // `lh` matches the textarea's.
            // Touch (coarse pointer): 16px at sm and md too, so iOS doesn't zoom the page on focus
            // (GEO-992). On the group, which the textarea inherits.
            size === "lg" ? "text-base" : "pointer-coarse:text-base text-sm",
            !autosize &&
              { none: "", vertical: "resize-y", horizontal: "resize-x", both: "resize" }[resize],
            "overflow-hidden",
            "bg-surface-base w-full rounded-[var(--sp-nested-radius,var(--radius-DEFAULT))]",
            "border-border-control border-2",
            "transition-[border-color,box-shadow] duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
            "hover:has-[:not(:disabled,:read-only)]:border-fg-muted",
            "has-[:focus-visible]:sp-focus-ring",
            "has-[[data-invalid]]:!border-danger",
            valid && "!border-success",
            "has-[:disabled]:bg-surface-sunken has-[:disabled]:opacity-[var(--sp-state-disabled-opacity)]",
            "has-[textarea:read-only]:bg-surface-sunken has-[textarea:read-only]:border-border-default",
          ),
          className,
        )}
      >
        <BaseField.Control
          ref={ref}
          // `rows` belongs to the rendered <textarea>; Field.Control's props are input-typed.
          render={<textarea rows={rows ?? 3} />}
          data-slot="textarea"
          className={cn(
            "text-fg-default placeholder:text-fg-muted w-full bg-transparent outline-none",
            // Padding matches Input (GEO-991): px-3 at every size and density, and a top/bottom
            // padding that puts the first line where Input's text sits, so one row is as tall
            // as an Input of the same size. Follows size and density through the token.
            "px-3 py-[calc((var(--sp-textarea-height)_-_4px_-_1lh)/2)]",
            // Room for the valid check at the end of the first line
            valid && "pe-[calc(var(--sp-control-icon)_+_1rem)]",
            "disabled:cursor-not-allowed",
            autosize ? "[field-sizing:content]" : "",
            "resize-none",
            // Never shorter than an Input of the same size (Mantine); `rows` sets the rest
            "min-h-[calc(var(--sp-textarea-height)_-_4px)]",
          )}
          // Field.Control is typed for <input>; it renders our <textarea>, so its props apply.
          {...(props as React.ComponentProps<typeof BaseField.Control>)}
        />
        {valid && (
          <span
            data-slot="textarea-valid"
            // Where Input's valid check sits: end-2.5, centred on the first line, at the
            // density-aware icon size (as Input since GEO-954)
            className={cn(
              "text-success pointer-events-none absolute end-2.5 flex items-center",
              "top-0 h-[calc(var(--sp-textarea-height)_-_4px)]",
              "[&>svg]:size-[var(--sp-control-icon)]",
            )}
          >
            <CheckIcon aria-hidden="true" />
          </span>
        )}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";
