"use client";

import * as React from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { CaretDown, Check, X } from "@phosphor-icons/react";
import { keepRenderClassName } from "../../lib/keep-render-class-name";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import { Button } from "../Button/Button";
import { menuItemClasses } from "../Menu/Menu";
import { useFieldWarning } from "../../lib/field-warning";
import { ControlSizeContext, useReportControlSize, type ControlSize } from "../../lib/control-size";

/* ============================================================
 * Root
 * ============================================================ */

export type SelectSize = ControlSize;

interface SelectSizeContextValue {
  size: SelectSize;
  /** The Trigger reports the size its Field gives it (see Root) */
  reportSize: (size: SelectSize | undefined) => void;
}

const SelectSizeContext = React.createContext<SelectSizeContextValue | null>(null);
const useSelectSize = () => React.useContext(SelectSizeContext)?.size ?? "md";

export type SelectRootProps<
  Value,
  Multiple extends boolean | undefined = false,
> = React.ComponentProps<typeof BaseSelect.Root<Value, Multiple>> & {
  /**
   * Trigger height, text and list row size (GEO-990), from the density-aware control-height
   * tokens like Input and NumberField. Defaults to the size of the nearest Form.Root, Field.Root,
   * ButtonGroup or SizeProvider that sets one, then "md".
   */
  size?: SelectSize;
};

/**
 * Base UI's Root plus a size context. The size reaches the Trigger and the portalled list.
 * A Field can sit inside the Root (`<Root><Field.Root size="sm"><Trigger/>`), which the Root
 * can't see, so the Trigger reports the size it sees and that wins over what the Root
 * inherited (as in Combobox, GEO-989).
 */
/** Checked when called, so tests can stub NODE_ENV (as ButtonGroup) */
function isDev(): boolean {
  const env = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env;
  return env?.NODE_ENV !== "production";
}

/**
 * Would Base UI show this value raw? A primitive (or an object without `label`) has no label of
 * its own, and without `items` / `itemToStringLabel` the label can't be found until the list
 * mounts. Arrays (`multiple`) count if any entry would.
 */
function showsRaw(value: unknown): boolean {
  if (value == null) return false;
  if (Array.isArray(value)) return value.some(showsRaw);
  if (typeof value === "object") return !("label" in value);
  return true;
}

function firstRaw(value: unknown): string {
  const v = Array.isArray(value) ? value.find(showsRaw) : value;
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

function Root<Value, Multiple extends boolean | undefined = false>({
  size: sizeProp,
  ...props
}: SelectRootProps<Value, Multiple>) {
  // Dev warning, once per mount (George, GEO-990 "warning a"; MUI warns similarly). A preset
  // value with nothing to label it shows raw ("cherry") until the list first opens: Base UI only
  // knows the items' text once they mount. Checked on mount only: a value picked later from the
  // list is fine, because the items have mounted by then.
  const warned = React.useRef(false);
  React.useEffect(() => {
    if (warned.current || !isDev()) return;
    const initial = "value" in props ? props.value : props.defaultValue;
    if (props.items || props.itemToStringLabel || !showsRaw(initial)) return;
    warned.current = true;
    const raw = firstRaw(initial);
    console.warn(
      `[Southpaw] Select: "${raw}" shows as its raw value until the list first opens. ` +
        `Pass items to Select.Root to show its label, e.g. items={{ ${JSON.stringify(raw)}: "Label" }}.`,
    );
    // Mount only, by design (see above)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inheritedSize = React.useContext(ControlSizeContext);
  const [reportedSize, reportSize] = React.useState<SelectSize | undefined>(undefined);
  const size = sizeProp ?? reportedSize ?? inheritedSize ?? "md";
  const ctx = React.useMemo(() => ({ size, reportSize }), [size]);
  return (
    <SelectSizeContext.Provider value={ctx}>
      <BaseSelect.Root {...props} />
    </SelectSizeContext.Provider>
  );
}
Root.displayName = "Select.Root";

const triggerHeight: Record<SelectSize, string> = {
  sm: "[--sp-select-height:var(--sp-control-height-sm)]",
  md: "[--sp-select-height:var(--sp-control-height)]",
  lg: "[--sp-select-height:var(--sp-control-height-lg)]",
};

/* ============================================================
 * Trigger
 * ============================================================ */

interface SelectTriggerProps extends React.ComponentProps<typeof BaseSelect.Trigger> {
  /** Show valid/success state — green border */
  valid?: boolean;
  /**
   * Amber border for a warning that doesn't block (GEO-955). Defaults to the Field.Root's
   * `warning`; this prop wins. It outranks `valid`, `invalid` outranks it, and a disabled or
   * read-only Select shows none. The message is Field.Warning.
   */
  warning?: boolean;
  /** Show a clear button when a value is selected. Pass the onClear callback. */
  onClear?: () => void;
}

const Trigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(
  ({ className, valid: validProp, warning: warningProp, onClear, children, ...props }, ref) => {
    // Disabled and read-only live on Root: the trigger's disabled / data-[readonly] classes
    // below clear the border instead
    const warning = useFieldWarning(warningProp);
    const valid = validProp && !warning;
    const sizeCtx = React.useContext(SelectSizeContext);
    useReportControlSize(sizeCtx?.reportSize);
    const size = sizeCtx?.size ?? "md";
    return (
      <BaseSelect.Trigger
        ref={ref}
        data-slot="select-trigger"
        data-size={size}
        data-warning={warning ? "" : undefined}
        className={mergeClassName(
          cn(
            "bg-surface-base text-fg-default inline-flex h-[var(--sp-select-height)] w-full items-center justify-between gap-2 rounded-[var(--sp-nested-radius,var(--radius-DEFAULT))] px-3",
            triggerHeight[size],
            // lg: text-base, like Input, NumberField and Button. Touch: 16px at sm and md too, to
            // match an Input beside it (GEO-992; a button, so no zoom of its own)
            size === "lg" ? "text-base" : "pointer-coarse:text-base text-sm",
            "border-border-control border-2",
            "transition-[border-color,box-shadow] duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
            "hover:border-fg-muted",
            "focus-visible:sp-focus-ring",
            // Open: keyed to aria-expanded, not data-popup-open (a Tooltip trigger sets that too; GEO-970).
            "aria-expanded:border-accent",
            "data-[invalid]:!border-danger",
            valid && "!border-success",
            // Warning (GEO-955): data-[invalid]:!border-danger outranks it; disabled and
            // read-only (state variants) clear it
            warning && "border-warning hover:border-warning disabled:border-border-control",
            "disabled:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-[var(--sp-state-disabled-opacity)]",
            "data-[readonly]:bg-surface-sunken data-[readonly]:border-border-default",
          ),
          className,
        )}
        {...props}
        // render={<Button className={fn} />}: keep the function for the element (GEO-958)
        render={keepRenderClassName(props.render)}
      >
        {children ?? <Value />}
        <span className="flex shrink-0 items-center gap-1.5">
          {onClear && (
            <>
              <ClearButton onClear={onClear} />
              <span className="bg-border-default h-4 w-px" aria-hidden="true" />
            </>
          )}
          <SelectIcon />
        </span>
      </BaseSelect.Trigger>
    );
  },
);
Trigger.displayName = "Select.Trigger";

/* ============================================================
 * Clear button (internal)
 * ============================================================ */

function ClearButton({ onClear }: { onClear: () => void }) {
  const size = useSelectSize();
  return (
    <Button
      size="icon"
      variant="ghost"
      srOnly="Clear selection"
      icon={<X aria-hidden="true" />}
      data-slot="select-clear"
      // Never under 24px (WCAG 2.5.8; it was 20px before GEO-990): max(24px, height − 16px), the
      // same rule as Combobox's clear. The X follows the chevron (14px, 16px at lg): Button's
      // icon slot sizes svgs to --sp-control-icon (20px), so it's overridden here.
      className={cn(
        "text-fg-muted hover:text-fg-default !h-[max(1.5rem,calc(var(--sp-select-height)-1rem))] !min-h-0 !w-[max(1.5rem,calc(var(--sp-select-height)-1rem))] !min-w-0 !rounded-full",
        size === "lg" ? "[&_svg]:!size-4" : "[&_svg]:!size-3.5",
      )}
      tabIndex={-1}
      nativeButton={false}
      render={<span role="button" />}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClear();
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    />
  );
}

/* ============================================================
 * Value
 * ============================================================ */

const Value = React.forwardRef<HTMLSpanElement, React.ComponentProps<typeof BaseSelect.Value>>(
  ({ className, ...props }, ref) => (
    <BaseSelect.Value
      ref={ref}
      data-slot="select-value"
      // No text size: it inherits the Trigger's (text-sm, or text-base at lg)
      className={mergeClassName(cn("data-[placeholder]:text-fg-muted"), className)}
      {...props}
    />
  ),
);
Value.displayName = "Select.Value";

/* ============================================================
 * Icon (chevron)
 * ============================================================ */

const SelectIcon = React.forwardRef<HTMLSpanElement, React.ComponentProps<typeof BaseSelect.Icon>>(
  ({ className, children, ...props }, ref) => {
    const size = useSelectSize();
    return (
      <BaseSelect.Icon
        ref={ref}
        data-slot="select-icon"
        className={mergeClassName(
          cn(
            "text-fg-muted transition-transform duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
            "[[aria-expanded=true]_&]:rotate-180",
          ),
          className,
        )}
        {...props}
      >
        {/* The chevron follows the text: 14px, 16px at lg (Mantine, Chakra, Spectrum) */}
        {children ?? <CaretDown weight="bold" className={size === "lg" ? "size-4" : "size-3.5"} />}
      </BaseSelect.Icon>
    );
  },
);
SelectIcon.displayName = "Select.Icon";

/* ============================================================
 * Portal + Backdrop
 * ============================================================ */

const Portal = BaseSelect.Portal;
const Backdrop = BaseSelect.Backdrop;

/* ============================================================
 * Positioner
 * ============================================================ */

const Positioner = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof BaseSelect.Positioner>
>(({ className, sideOffset = 4, alignItemWithTrigger = false, ...props }, ref) => (
  <BaseSelect.Positioner
    ref={ref}
    data-slot="select-positioner"
    sideOffset={sideOffset}
    alignItemWithTrigger={alignItemWithTrigger}
    className={mergeClassName(cn("outline-none"), className)}
    {...props}
  />
));
Positioner.displayName = "Select.Positioner";

/* ============================================================
 * Popup
 * ============================================================ */

const Popup = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseSelect.Popup>>(
  ({ className, ...props }, ref) => (
    <BaseSelect.Popup
      ref={ref}
      data-slot="select-popup"
      data-size={useSelectSize()}
      className={mergeClassName(
        cn(
          "bg-surface-overlay z-50 max-h-[var(--available-height)] min-w-[var(--anchor-width)] overflow-y-auto rounded-[var(--radius-DEFAULT)] p-1 outline-none",
          "border-border-default border shadow-lg",
          // Entry/exit animation
          "origin-[var(--transform-origin)]",
          "transition-[transform,scale,opacity] duration-[var(--sp-duration-fast)] ease-[var(--sp-easing-default)]",
          "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
          "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
        ),
        className,
      )}
      {...props}
    />
  ),
);
Popup.displayName = "Select.Popup";

/* ============================================================
 * List
 * ============================================================ */

interface SelectListProps extends React.ComponentProps<typeof BaseSelect.List> {
  /** Enable CSS content-visibility optimisation for long lists (100+ items). */
  virtualized?: boolean;
}

const List = React.forwardRef<HTMLDivElement, SelectListProps>(
  ({ className, virtualized, ...props }, ref) => (
    <BaseSelect.List
      ref={ref}
      data-slot="select-list"
      className={mergeClassName(
        cn(
          "outline-none",
          virtualized && "[contain-intrinsic-size:auto_2000px] [content-visibility:auto]",
        ),
        className,
      )}
      {...props}
    />
  ),
);
List.displayName = "Select.List";

/* ============================================================
 * Item
 * ============================================================ */

const Item = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseSelect.Item>>(
  ({ className, children, ...props }, ref) => {
    const size = useSelectSize();
    return (
      <BaseSelect.Item
        ref={ref}
        data-slot="select-item"
        className={mergeClassName(
          cn(
            // Menu's rows (GEO-990), as Combobox uses: sized with the trigger, and a 2px accent
            // bar on the highlighted row. The tint alone is 1.2–1.45:1, under the 3:1 a focus
            // indicator needs (WCAG 1.4.11). `inset` leaves room for the check.
            menuItemClasses({ size, highlight: "subtle", dividers: false, inset: true }),
            "data-[disabled]:pointer-events-none",
          ),
          className,
        )}
        {...props}
      >
        {children}
      </BaseSelect.Item>
    );
  },
);
Item.displayName = "Select.Item";

/* ============================================================
 * ItemIndicator
 * ============================================================ */

const ItemIndicator = React.forwardRef<
  HTMLSpanElement,
  React.ComponentProps<typeof BaseSelect.ItemIndicator>
>(({ className, children, ...props }, ref) => {
  const size = useSelectSize();
  return (
    <BaseSelect.ItemIndicator
      ref={ref}
      data-slot="select-item-indicator"
      className={mergeClassName(
        cn(
          "text-accent absolute start-2 flex items-center justify-center",
          size === "lg" ? "size-5" : "size-4",
        ),
        className,
      )}
      {...props}
    >
      {children ?? <Check className={size === "lg" ? "size-4" : "size-3.5"} />}
    </BaseSelect.ItemIndicator>
  );
});
ItemIndicator.displayName = "Select.ItemIndicator";

/* ============================================================
 * ItemText
 * ============================================================ */

const ItemText = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseSelect.ItemText>>(
  ({ className, ...props }, ref) => (
    <BaseSelect.ItemText
      ref={ref}
      data-slot="select-item-text"
      className={mergeClassName(cn(""), className)}
      {...props}
    />
  ),
);
ItemText.displayName = "Select.ItemText";

/* ============================================================
 * Arrow
 * ============================================================ */

const Arrow = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseSelect.Arrow>>(
  ({ className, ...props }, ref) => (
    <BaseSelect.Arrow
      ref={ref}
      data-slot="select-arrow"
      className={mergeClassName(cn("fill-surface-overlay stroke-border-default"), className)}
      {...props}
    />
  ),
);
Arrow.displayName = "Select.Arrow";

/* ============================================================
 * Group + GroupLabel
 * ============================================================ */

const Group = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseSelect.Group>>(
  ({ className, ...props }, ref) => (
    <BaseSelect.Group
      ref={ref}
      data-slot="select-group"
      className={mergeClassName(cn(""), className)}
      {...props}
    />
  ),
);
Group.displayName = "Select.Group";

const GroupLabel = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof BaseSelect.GroupLabel>
>(({ className, ...props }, ref) => (
  <BaseSelect.GroupLabel
    ref={ref}
    data-slot="select-group-label"
    className={mergeClassName(cn("text-fg-muted px-2 py-1.5 text-xs font-semibold"), className)}
    {...props}
  />
));
GroupLabel.displayName = "Select.GroupLabel";

/* ============================================================
 * Separator
 * ============================================================ */

const Separator = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof BaseSelect.Separator>
>(({ className, ...props }, ref) => (
  <BaseSelect.Separator
    ref={ref}
    data-slot="select-separator"
    className={mergeClassName(cn("bg-border-default -mx-1 my-1 h-px"), className)}
    {...props}
  />
));
Separator.displayName = "Select.Separator";

/* ============================================================
 * Scroll arrows
 * ============================================================ */

const ScrollUpArrow = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof BaseSelect.ScrollUpArrow>
>(({ className, ...props }, ref) => (
  <BaseSelect.ScrollUpArrow
    ref={ref}
    data-slot="select-scroll-up-arrow"
    className={mergeClassName(cn("text-fg-muted flex items-center justify-center py-1"), className)}
    {...props}
  />
));
ScrollUpArrow.displayName = "Select.ScrollUpArrow";

const ScrollDownArrow = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof BaseSelect.ScrollDownArrow>
>(({ className, ...props }, ref) => (
  <BaseSelect.ScrollDownArrow
    ref={ref}
    data-slot="select-scroll-down-arrow"
    className={mergeClassName(cn("text-fg-muted flex items-center justify-center py-1"), className)}
    {...props}
  />
));
ScrollDownArrow.displayName = "Select.ScrollDownArrow";

/* ============================================================
 * Compound export
 * ============================================================ */

// Parts for the server-safe namespace in ./Select (GEO-972). One named export
// each: a Server Component can't read properties off a client module.
export {
  Root as SelectRoot,
  Trigger as SelectTrigger,
  Value as SelectValue,
  SelectIcon as SelectPartIcon,
  Portal as SelectPortal,
  Backdrop as SelectBackdrop,
  Positioner as SelectPositioner,
  Popup as SelectPopup,
  List as SelectList,
  Item as SelectItem,
  ItemIndicator as SelectItemIndicator,
  ItemText as SelectItemText,
  Arrow as SelectArrow,
  Group as SelectGroup,
  GroupLabel as SelectGroupLabel,
  Separator as SelectSeparator,
  ScrollUpArrow as SelectScrollUpArrow,
  ScrollDownArrow as SelectScrollDownArrow,
};
