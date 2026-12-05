"use client";

import * as React from "react";
import { useFieldOrphanLabelledBy } from "../../lib/field-label";
import { Button as BaseButton } from "@base-ui/react/button";
import { Spinner } from "../Spinner/Spinner";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import { ButtonGroupContext } from "../ButtonGroup/context";
import { ControlSizeContext } from "../../lib/control-size";

export interface ButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, "color"> {
  /** Visible text label. Use this or children — label takes precedence. */
  label?: string;
  /** Visual style */
  variant?: "solid" | "outline" | "ghost";
  /** Color intent */
  color?: "default" | "brand" | "danger" | "inverse";
  /**
   * Size — "icon" renders a square button. Defaults to the ButtonGroup size, then the nearest
   * sized Form.Root or Field.Root, then "md".
   */
  size?: "sm" | "md" | "lg" | "icon";
  /** Icon element to render alongside or instead of text */
  icon?: React.ReactNode;
  /** Position of the icon relative to text */
  iconPosition?: "start" | "end";
  /** Screen reader label — use for icon-only buttons or to override the visible label */
  srOnly?: string;
  /**
   * Show a loading spinner in place of the icon. The button can't be activated, but it stays
   * focusable (`aria-disabled` + `aria-busy`), so pressing it doesn't drop focus to the page.
   */
  loading?: boolean;
  /**
   * Looks and acts disabled but stays focusable and hoverable (Primer `inactive`), so a
   * Tooltip can explain why it's unavailable. Exposed as `aria-disabled="true"`; clicks and
   * Enter/Space do nothing. Prefer `disabled` when no explanation is needed.
   */
  inactive?: boolean;
}

/** Drop `hover:` classes (inactive buttons must not react to hover). Source keeps the literals. */
function withoutHover(classes: string | undefined): string | undefined {
  return classes
    ?.split(" ")
    .filter((c) => !c.startsWith("hover:"))
    .join(" ");
}

// The icon (or loading Spinner) slot. inline-flex + centred: a Spinner is an inline-flex
// <span> around its svg, so as a plain inline child it sat on the text baseline and the
// descender space pushed it 2–3px up (GEO-978). `[&_svg]` (not `>`) also reaches the
// Spinner's nested svg, so idle icon and spinner are the same --sp-control-icon size.
const iconSlotClasses =
  "inline-flex shrink-0 items-center justify-center [&_svg]:h-[var(--sp-control-icon)] [&_svg]:w-[var(--sp-control-icon)]";

// Color × variant class map
const colorVariantClasses: Record<string, Record<string, string>> = {
  default: {
    solid: "bg-accent text-fg-on-brand hover:bg-accent/90",
    outline:
      "border-2 border-border-control text-fg-default bg-transparent hover:bg-[var(--sp-state-hover)]",
    ghost: "text-fg-default bg-transparent hover:bg-[var(--sp-state-hover)]",
  },
  brand: {
    solid: "bg-brand text-fg-on-brand hover:bg-brand/90",
    outline: "border-2 border-brand text-brand bg-transparent hover:bg-brand/10",
    ghost: "text-brand bg-transparent hover:bg-brand/10",
  },
  danger: {
    solid: "bg-danger text-fg-on-danger hover:bg-danger/90",
    outline: "border-2 border-danger text-danger bg-transparent hover:bg-danger/10",
    ghost: "text-danger bg-transparent hover:bg-danger/10",
  },
  inverse: {
    solid: "bg-surface-base text-fg-default hover:bg-surface-base/90",
    outline:
      "border-2 border-surface-base text-surface-base bg-transparent hover:bg-surface-base/10",
    ghost: "text-surface-base bg-transparent hover:bg-surface-base/10",
  },
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      label,
      variant: variantProp,
      color: colorProp,
      size: sizeProp,
      icon,
      iconPosition = "start",
      srOnly,
      loading = false,
      inactive = false,
      disabled: disabledProp,
      children,
      ...props
    },
    ref,
  ) => {
    // Inside a ButtonGroup, the group's size/variant/color are defaults; the Button's own
    // props win. `disabled` from the group disables every Button (GEO-896).
    const group = React.useContext(ButtonGroupContext);
    const variant = variantProp ?? group?.variant ?? "solid";
    const color = colorProp ?? group?.color ?? "default";
    // The prop, then the ButtonGroup, then the nearest sized Form or Field (GEO-989; Ant, S2,
    // Carbon), then md. A ButtonGroup also provides the shared size, so the order holds inside one.
    const inherited = React.useContext(ControlSizeContext);
    const size = sizeProp ?? group?.size ?? inherited ?? "md";
    // Icon-only buttons are square at the inherited height
    const squareSize = group?.size ?? inherited ?? "md";
    const disabled = Boolean(group?.disabled) || disabledProp;
    // Inactive only applies while the button isn't genuinely disabled or loading.
    const isInactive = inactive && !disabled && !loading;
    const isIconOnly = size === "icon";
    // Can't be pressed right now: no hover, no press, a not-allowed / progress cursor
    const unavailable = Boolean(disabled) || loading || isInactive;
    // When loading, show spinner in place of icon
    // The spinner is decorative here: the button itself is aria-busy, and the spinner's own
    // "Loading" would otherwise join the name ("Loading Saving"), so the name stops matching the
    // visible label (WCAG 2.5.3, GEO-935).
    const displayIcon = loading ? <Spinner aria-hidden="true" /> : icon;
    const hasIcon = !!(displayIcon || loading);
    const iconStart = hasIcon && iconPosition === "start";
    const iconEnd = hasIcon && iconPosition === "end";
    // label prop takes precedence over children
    const textContent = label ?? children;
    // For icon-only buttons, use srOnly or label for accessibility
    const ariaLabel = srOnly ?? (isIconOnly && typeof label === "string" ? label : undefined);

    // GEO-994: the only control in a Field takes the Field label next to its own text
    const labelled = useFieldOrphanLabelledBy(props.id, props["aria-labelledby"]);

    return (
      <BaseButton
        ref={ref}
        data-slot="button"
        data-variant={variant}
        aria-label={ariaLabel}
        aria-busy={loading || undefined}
        disabled={loading || disabled || isInactive}
        // Base UI keeps a focusable-when-disabled button in the tab order with aria-disabled
        // and swallows activation (GEO-932: Primer `inactive`).
        // Loading too (GEO-935): a native `disabled` would blur the button the user just
        // pressed, dropping focus to <body>. An explicitly `disabled` button stays native.
        focusableWhenDisabled={isInactive || (loading && !disabled) || undefined}
        data-inactive={isInactive ? "" : undefined}
        className={mergeClassName(
          cn(
            // Base
            "inline-flex cursor-pointer items-center justify-center font-medium",
            // Gap between icon/spinner and text (only when both present)
            !isIconOnly && hasIcon && "gap-2",
            // Shape — uses nested radius when container sets it, otherwise default
            "rounded-[var(--sp-nested-radius,var(--radius-DEFAULT))]",
            // Motion (Emil's easing)
            "transition-[color,background-color,border-color,box-shadow,transform]",
            "duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
            // Press feedback (Emil's scale) — only when it can be pressed
            !unavailable && "active:scale-[var(--sp-scale-press)]",
            // Focus — two-tone ring
            "focus-visible:sp-focus-ring",
            // Disabled / loading / inactive keep pointer events, so the cursor shows:
            // not-allowed, or progress while loading (GEO-978). Before, `pointer-events: none`
            // left the computed cursor at `pointer` and the real one was whatever lay
            // underneath. Clicks are still ignored: disabled is native, and Base UI swallows
            // activation while loading or inactive. Hover and press effects are removed below.
            loading ? "cursor-progress" : unavailable && "cursor-not-allowed",
            // Loading is natively disabled too, but it isn't "unavailable": it keeps a light 90%
            // fade (busy) instead of the disabled fade. Before GEO-961 the :disabled rule won
            // (higher specificity), so a loading Button showed at the full disabled fade.
            loading ? "opacity-90" : "disabled:opacity-[var(--sp-state-disabled-opacity)]",
            // Inactive: the disabled look, focusable, so a Tooltip can explain why.
            isInactive && "opacity-[var(--sp-state-disabled-opacity)]",

            // Color × Variant (no hover when it can't be pressed)
            unavailable
              ? withoutHover(colorVariantClasses[color]?.[variant])
              : colorVariantClasses[color]?.[variant],

            // Sizes (density-aware) — tighten padding on icon side
            // Icon-only buttons are square; inside a sized ButtonGroup, Form or Field they match
            // its height.
            isIconOnly &&
              squareSize === "sm" &&
              "h-[var(--sp-control-height-sm)] w-[var(--sp-control-height-sm)]",
            isIconOnly &&
              squareSize === "lg" &&
              "h-[var(--sp-control-height-lg)] w-[var(--sp-control-height-lg)]",
            isIconOnly &&
              squareSize === "md" &&
              "h-[var(--sp-control-height)] w-[var(--sp-control-height)]",
            size === "sm" && !hasIcon && "h-[var(--sp-control-height-sm)] px-3 text-sm",
            size === "sm" && iconStart && "h-[var(--sp-control-height-sm)] pl-2 pr-3 text-sm",
            size === "sm" && iconEnd && "h-[var(--sp-control-height-sm)] pl-3 pr-2 text-sm",
            size === "md" && !hasIcon && "h-[var(--sp-control-height)] px-4 text-sm",
            size === "md" && iconStart && "h-[var(--sp-control-height)] pl-3 pr-4 text-sm",
            size === "md" && iconEnd && "h-[var(--sp-control-height)] pl-4 pr-3 text-sm",
            size === "lg" && !hasIcon && "h-[var(--sp-control-height-lg)] px-6 text-base",
            size === "lg" && iconStart && "h-[var(--sp-control-height-lg)] pl-4 pr-6 text-base",
            size === "lg" && iconEnd && "h-[var(--sp-control-height-lg)] pl-6 pr-4 text-base",
          ),
          className,
        )}
        {...props}
        id={labelled.id}
        aria-labelledby={labelled["aria-labelledby"]}
      >
        {isIconOnly ? (
          <span data-slot="button-icon" className={iconSlotClasses}>
            {displayIcon ?? textContent}
          </span>
        ) : (
          <>
            {hasIcon && iconPosition === "start" && (
              <span data-slot="button-icon" className={iconSlotClasses}>
                {displayIcon}
              </span>
            )}
            {srOnly && !isIconOnly ? (
              <>
                <span className="sr-only">{srOnly}</span>
                {textContent}
              </>
            ) : (
              textContent
            )}
            {hasIcon && iconPosition === "end" && (
              <span data-slot="button-icon" className={iconSlotClasses}>
                {displayIcon}
              </span>
            )}
          </>
        )}
      </BaseButton>
    );
  },
);

Button.displayName = "Button";
