"use client";

import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { Warning as WarningIcon, WarningCircle } from "@phosphor-icons/react";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import {
  FormFieldContext,
  FormWarningsContext,
  toMessages,
  type FieldWarnResult,
} from "../Form/context";
import { useFormContext } from "@base-ui/react/internals/form-context";
import { ControlSizeProvider, type ControlSize } from "../../lib/control-size";
import { FieldWarningContext } from "../../lib/field-warning";
import { useFieldRootContext } from "@base-ui/react/internals/field-root-context";
import { useLabelableContext } from "@base-ui/react/internals/labelable-provider";
import {
  FieldOrphanLabelContext,
  SetFieldOrphanLabelContext,
  focusLabelledControl,
  isLabelable,
  type FieldLabelMode,
} from "../../lib/field-label";

/**
 * Whether the nearest Field.Root was given `invalid` (e.g. app or server validation). Base UI's
 * Field.Error only renders for real constraint validity or `match`, so a Root `invalid` alone
 * gave a red field with no message (GEO-957). Field.Error reads this to default `match`.
 */
const FieldInvalidContext = React.createContext(false);

/* ----- Root ----- */
interface FieldRootProps extends React.ComponentProps<typeof BaseField.Root> {
  /** Layout orientation. Horizontal stacks vertically on mobile automatically. */
  orientation?: "vertical" | "horizontal";
  /**
   * Default size for the controls inside (GEO-954). The nearest sized container wins (so this
   * beats an outer Form.Root `size`), and a control's own `size` wins over all of them. Only the
   * control changes: the label, description and error keep their size.
   */
  size?: ControlSize;
  /**
   * A warning that doesn't block (GEO-955): the controls inside get an amber border and
   * Field.Warning shows its message. Unlike `invalid`, it never sets `aria-invalid`. A control's
   * own `warning` wins; `invalid` outranks it on the border; a disabled Field shows none.
   */
  warning?: boolean;
  /**
   * A check whose message is a warning, not an error (GEO-999; Ant's `warningOnly`, Redux
   * Form's `warn`). It never makes the field invalid or blocks submit. It runs when focus leaves
   * the field, then on every change while a warning shows, and again on submit (its warnings
   * reach `onFormSubmit` in `details.warnings`). Field.Warning with no children shows it.
   */
  warn?: (value: unknown, formValues: Record<string, unknown>) => FieldWarnResult;
}

/** GEO-999: the Field's validated warning messages (its `warn`, and the Form's by name). */
const FieldWarningMessagesContext = React.createContext<string[]>([]);

const Root = React.forwardRef<HTMLDivElement, FieldRootProps>(
  (
    { className, orientation: orientationProp, size, warning = false, warn, children, ...props },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const ref = React.useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );
    // GEO-935: inside a Form, the Form's layout is the default; the Field's own prop wins
    const formDefaults = React.useContext(FormFieldContext);
    const orientation = orientationProp ?? formDefaults?.orientation ?? "vertical";
    // Disabled suppresses the warning (Carbon). The attribute follows the Field's own prop; the
    // context (controls and Field.Warning) also follows a disabled Form or fieldset, below.
    const warningActive = warning && !props.disabled;
    return (
      <ControlSizeProvider size={size}>
        <FieldInvalidContext.Provider value={Boolean(props.invalid)}>
          <BaseField.Root
            ref={ref}
            data-slot="field"
            data-orientation={orientation}
            data-warning={warningActive ? "" : undefined}
            className={mergeClassName(
              cn(
                "flex gap-1.5",
                orientation === "vertical" && "w-full flex-col",
                orientation === "horizontal" && "flex-col sm:flex-row sm:items-start sm:gap-4",
              ),
              className,
            )}
            {...props}
          >
            <WarningScope warning={warning} warn={warn} name={props.name} rootRef={rootRef}>
              <OrphanLabelScope>{children}</OrphanLabelScope>
            </WarningScope>
          </BaseField.Root>
        </FieldInvalidContext.Provider>
      </ControlSizeProvider>
    );
  },
);
Root.displayName = "Field.Root";

/**
 * Provides the warning inside Base UI's Field, whose `disabled` also covers a disabled Base UI
 * Fieldset around it (Form `disabled`, a disabled ButtonGroup). So a disabled Form shows no
 * warning message or amber border either (sign-off /improve finding, GEO-955).
 */
function WarningScope({
  warning,
  warn,
  name,
  rootRef,
  children,
}: {
  warning: boolean;
  warn?: FieldRootProps["warn"];
  name?: string;
  rootRef: React.RefObject<HTMLDivElement | null>;
  children?: React.ReactNode;
}) {
  const { disabled } = useFieldRootContext(true) ?? {};
  const baseForm = useFormContext();
  const formWarnings = React.useContext(FormWarningsContext);

  // GEO-999: `warn` runs against Base UI's form registry: this field's own entry (found by its
  // control, so an unnamed field works too) and every named field's value.
  const warnRef = React.useRef(warn);
  warnRef.current = warn;
  const runWarn = React.useCallback((): string[] => {
    const check = warnRef.current;
    if (!check) return [];
    const root = rootRef.current;
    const fields = Array.from(baseForm.formRef.current?.fields.values() ?? []);
    const formValues: Record<string, unknown> = {};
    for (const field of fields) if (field.name) formValues[field.name] = field.getValue();
    const own = fields.find((field) => {
      const control = field.controlRef.current;
      return root && control ? root.contains(control) : false;
    });
    const value = own ? own.getValue() : name ? formValues[name] : undefined;
    return toMessages(check(value, formValues));
  }, [baseForm, name, rootRef]);

  const [ownMessages, setOwnMessages] = React.useState<string[]>([]);
  const disabledRef = React.useRef(disabled);
  disabledRef.current = disabled;
  const formMessages = (name && formWarnings?.byName[name]) || [];
  const messages = React.useMemo(
    () => Array.from(new Set([...ownMessages, ...formMessages])),
    // formMessages is a new array each render; compare by content
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ownMessages, formMessages.join("\u0000")],
  );

  // Register with the Form, so a submit can collect every field's warnings
  const register = formWarnings?.register;
  React.useEffect(() => {
    if (!register || !warn) return;
    const key = Symbol();
    return register(key, {
      name,
      run: () => {
        // A disabled field isn't submitted, so its warnings aren't either
        if (disabledRef.current) return [];
        const next = runWarn();
        setOwnMessages(next);
        return next;
      },
    });
  }, [register, warn, name, runWarn]);

  // On blur (focus leaves the field), then on every change while a warning shows. Read after
  // the event, once the control has committed its value.
  const showingRef = React.useRef(false);
  showingRef.current = messages.length > 0;
  const fieldEvent = formWarnings?.fieldEvent;
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = (fn: () => void) => {
      clearTimeout(timer);
      timer = setTimeout(fn, 0);
    };
    const onFocusOut = (event: FocusEvent) => {
      const to = event.relatedTarget as Node | null;
      if (to && root.contains(to)) return;
      later(() => {
        if (warnRef.current) setOwnMessages(runWarn());
        fieldEvent?.(name, "blur");
      });
    };
    const onChange = () => {
      if (!showingRef.current) return;
      later(() => {
        if (warnRef.current) setOwnMessages(runWarn());
        fieldEvent?.(name, "change");
      });
    };
    // A form reset puts the value back, so the field's own warning goes too
    const form = root.closest("form");
    const onReset = () => {
      clearTimeout(timer);
      setOwnMessages([]);
    };
    form?.addEventListener("reset", onReset);
    root.addEventListener("focusout", onFocusOut);
    root.addEventListener("input", onChange);
    root.addEventListener("change", onChange);
    // Base UI controls that aren't native inputs (Select, Combobox values, Checkbox) commit
    // through clicks and keys; re-check after those too while a warning shows
    root.addEventListener("click", onChange);
    root.addEventListener("keyup", onChange);
    return () => {
      clearTimeout(timer);
      form?.removeEventListener("reset", onReset);
      root.removeEventListener("focusout", onFocusOut);
      root.removeEventListener("input", onChange);
      root.removeEventListener("change", onChange);
      root.removeEventListener("click", onChange);
      root.removeEventListener("keyup", onChange);
    };
  }, [rootRef, runWarn, fieldEvent, name]);

  const active = (warning || messages.length > 0) && !disabled;
  return (
    <FieldWarningContext.Provider value={active}>
      <FieldWarningMessagesContext.Provider value={disabled ? [] : messages}>
        {children}
      </FieldWarningMessagesContext.Provider>
    </FieldWarningContext.Provider>
  );
}

/**
 * GEO-994: when nothing in the Field is labelable (a lone Toggle or Button), Field.Label
 * publishes its id here and those controls take it in `aria-labelledby`.
 */
function OrphanLabelScope({ children }: { children?: React.ReactNode }) {
  const [orphanLabelId, setOrphanLabelId] = React.useState<string | undefined>(undefined);
  return (
    <SetFieldOrphanLabelContext.Provider value={setOrphanLabelId}>
      <FieldOrphanLabelContext.Provider value={orphanLabelId}>
        {children}
      </FieldOrphanLabelContext.Provider>
    </SetFieldOrphanLabelContext.Provider>
  );
}

/* ----- Content (groups control + description in horizontal layout) ----- */
const Content = React.forwardRef<HTMLDivElement, React.ComponentPropsWithRef<"div">>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="field-content"
      className={mergeClassName(cn("flex flex-1 flex-col gap-1.5"), className)}
      {...props}
    />
  ),
);
Content.displayName = "Field.Content";

/* ----- Label ----- */
interface FieldLabelProps extends React.ComponentProps<typeof BaseField.Label> {
  /** Show a required indicator (*) after the label */
  required?: boolean;
  /** Show an "(Optional)" indicator after the label. Use when most fields are required — mark the minority. */
  optional?: boolean;
}

const Label = React.forwardRef<HTMLLabelElement, FieldLabelProps>(
  ({ className, required, optional, children, onClick, ...props }, forwardedRef) => {
    // GEO-994: a `<label for>` only when the control is labelable. A group (it registers a
    // `null` control id) or a Field with nothing labelable gets a non-`<label>` that names the
    // control through `aria-labelledby`; clicking it focuses the control's current tab stop.
    // A consumer's `render` or `nativeLabel` decides for itself.
    const { controlId, labelId } = useLabelableContext();
    const setOrphan = React.useContext(SetFieldOrphanLabelContext);
    const labelRef = React.useRef<HTMLElement | null>(null);
    const ref = React.useCallback(
      (node: HTMLElement | null) => {
        labelRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node as HTMLLabelElement);
        else if (forwardedRef) forwardedRef.current = node as HTMLLabelElement;
      },
      [forwardedRef],
    );
    const consumerDecides = props.render !== undefined || props.nativeLabel !== undefined;
    const [mode, setMode] = React.useState<FieldLabelMode>("native");
    // Every commit: the control can mount, unmount or change id after the label. A DOM
    // lookup by id is cheap, and an unchanged mode doesn't re-render (so no update loop).
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deliberately runs on every commit
    React.useLayoutEffect(() => {
      if (consumerDecides) return;
      if (controlId === null) {
        setMode("group");
        return;
      }
      const doc = labelRef.current?.ownerDocument;
      const control = controlId && doc ? doc.getElementById(controlId) : null;
      setMode(control && isLabelable(control) ? "native" : "orphan");
    });
    const orphanId = mode === "orphan" && !consumerDecides ? labelId : undefined;
    React.useLayoutEffect(() => {
      if (!setOrphan || !orphanId) return;
      setOrphan(orphanId);
      return () => setOrphan(undefined);
    }, [setOrphan, orphanId]);
    const native = consumerDecides || mode === "native";

    // GEO-935 (approved shared change): inside a Form, the Form's `necessity` decides the
    // marking. "optional": "(optional)" text and no asterisk (GOV.UK); "required": "(required)"
    // text; "none": nothing. Outside a Form, the asterisk and "(Optional)" stay as before.
    const form = React.useContext(FormFieldContext);
    const formText = !form
      ? null
      : form.necessity === "optional" && optional
        ? form.labels.optional
        : form.necessity === "required" && required
          ? form.labels.required
          : null;

    let marking: React.ReactNode = null;
    if (form) {
      // Part of the label, so screen readers hear it too (GOV.UK). A real space, so the name
      // reads "Nickname (optional)", not "Nickname(optional)".
      marking = formText ? (
        <>
          {" "}
          <span data-slot="field-necessity" className="text-fg-muted font-normal">
            {formText}
          </span>
        </>
      ) : null;
    } else if (required) {
      marking = (
        <span className="text-danger ml-0.5" aria-hidden="true">
          *
        </span>
      );
    } else if (optional) {
      marking = (
        <span className="text-fg-muted ml-1 text-xs font-normal" aria-hidden="true">
          (Optional)
        </span>
      );
    }

    return (
      <BaseField.Label
        ref={ref}
        data-slot="field-label"
        {...(native ? {} : { nativeLabel: false, render: <div />, "data-label-for": mode })}
        data-necessity={form?.necessity}
        className={mergeClassName(
          cn(
            "text-fg-default text-sm font-medium",
            // Dim with its control when the field is disabled (Base UI sets data-disabled from
            // Field.Root, Field.Item, or an ancestor Fieldset / disabled ButtonGroup).
            "data-[disabled]:opacity-[var(--sp-state-disabled-opacity)]",
            // In horizontal layout on sm+: centred on the control, or level with a leading
            // description (GEO-935)
            "[[data-orientation=horizontal]:has(>[data-slot=field-content]>[data-slot=field-description]:first-child)>&]:sm:mt-0 [[data-orientation=horizontal]>&]:sm:mt-2.5 [[data-orientation=horizontal]>&]:sm:w-[var(--sp-field-label-width,8rem)] [[data-orientation=horizontal]>&]:sm:shrink-0",
          ),
          className,
        )}
        {...props}
        onClick={(event: Parameters<NonNullable<typeof onClick>>[0]) => {
          onClick?.(event);
          if (!native && !event.defaultPrevented) focusLabelledControl(event.currentTarget);
        }}
      >
        {children}
        {marking}
      </BaseField.Label>
    );
  },
);
Label.displayName = "Field.Label";

/* ----- Description (hint text) ----- */
const Description = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentProps<typeof BaseField.Description>
>(({ className, ...props }, ref) => (
  <BaseField.Description
    ref={ref}
    data-slot="field-description"
    className={mergeClassName(cn("text-fg-muted text-sm"), className)}
    {...props}
  />
));
Description.displayName = "Field.Description";

/* ----- Warning (GEO-955) ----- */
/*
 * A non-blocking warning message. It's a Base UI Description, so the control lists it in
 * `aria-describedby` and never gets `aria-invalid` (Carbon, Ant). It shows while the
 * Field.Root has `warning` (and isn't disabled), the way Field.Error shows for `invalid`.
 * Neutral text with an amber icon (Carbon): the text keeps full contrast. A visually hidden
 * "Warning: " prefix tells screen-reader users what it is (GOV.UK). Not a live region: it's read
 * with the control, like Field.Error. With an error too, put Field.Error first.
 */
interface FieldWarningProps extends React.ComponentProps<typeof BaseField.Description> {
  /** Hide the warning icon. Default: false */
  hideIcon?: boolean;
  /** The visually hidden prefix, for translation. Default: "Warning: " */
  srPrefix?: string;
}

const Warning = React.forwardRef<HTMLParagraphElement, FieldWarningProps>(
  ({ className, hideIcon = false, srPrefix = "Warning: ", children, ...props }, ref) => {
    const active = React.useContext(FieldWarningContext);
    // GEO-999: with no children, the validated warning (Field.Root `warn`, the Form's `warnings`
    // or `warningSchema`). Hidden while the field has an error (Carbon: invalid beats warn).
    // Children are the GEO-955 manual message and keep showing next to an error (decision 5a).
    const validated = React.useContext(FieldWarningMessagesContext);
    const rootInvalid = React.useContext(FieldInvalidContext);
    const { state } = useFieldRootContext(true) ?? {};
    const hasError = rootInvalid || state?.valid === false;
    const fromValidation = children == null || children === false;
    const content = fromValidation
      ? hasError || validated.length === 0
        ? null
        : validated.length === 1
          ? validated[0]
          : validated.map((message) => (
              <span key={message} className="block">
                {message}
              </span>
            ))
      : children;
    if (!active || content == null) return null;
    return (
      <BaseField.Description
        ref={ref}
        data-slot="field-warning"
        className={mergeClassName(cn("text-fg-default flex gap-1.5 text-sm"), className)}
        {...props}
      >
        {!hideIcon && (
          <WarningIcon
            aria-hidden="true"
            data-slot="field-warning-icon"
            weight="fill"
            className="text-warning mt-0.5 h-4 w-4 shrink-0"
          />
        )}
        <span>
          <span className="sr-only">{srPrefix}</span>
          {content}
        </span>
      </BaseField.Description>
    );
  },
);
Warning.displayName = "Field.Warning";

/* ----- Error ----- */
/*
 * BRIEF requirement: errors always have an icon and text,
 * with "Error:" prefixed for screen readers.
 *
 * Accepts children OR an errors array (for form library integration):
 *   <Field.Error errors={["Too short", "Must contain a number"]} />
 *   <Field.Error>Please enter a valid email.</Field.Error>
 */
interface FieldErrorProps extends React.ComponentProps<typeof BaseField.Error> {
  /** Hide the error icon. Default: false */
  hideIcon?: boolean;
  /** Array of error messages (from form libraries like react-hook-form, Zod, etc.) */
  errors?: string[];
}

const ErrorIcon = () => (
  <WarningCircle
    aria-hidden="true"
    data-slot="field-error-icon"
    weight="fill"
    className="mt-0.5 h-4 w-4 shrink-0"
  />
);

const Error = React.forwardRef<HTMLDivElement, FieldErrorProps>(
  ({ className, hideIcon = false, errors, children, match: matchProp, ...props }, ref) => {
    // Determine content: errors array takes precedence over children
    const hasMultiple = errors && errors.length > 1;
    const singleError = errors?.[0] ?? children;
    // GEO-957: a Root `invalid` (app/server validation) shows the message. An explicit `match`
    // and Base UI's constraint-validity behaviour are unchanged; an empty Error stays hidden.
    const rootInvalid = React.useContext(FieldInvalidContext);
    const hasContent = Boolean(errors?.length) || (children != null && children !== false);
    const match = matchProp ?? (rootInvalid && hasContent ? true : undefined);

    const classes = mergeClassName(cn("text-danger flex gap-1.5 text-sm"), className);
    const body = (message: React.ReactNode) => (
      <>
        {!hideIcon && <ErrorIcon />}
        <span>
          <span className="sr-only">Error: </span>
          {message}
        </span>
      </>
    );
    const list = (items: React.ReactNode[]) => (
      <ul className="list-inside list-disc">
        {items.map((error, i) => (
          <li key={i}>{error}</li>
        ))}
      </ul>
    );

    // GEO-935: no message given, so show the field's own. Base UI puts it in the default
    // children (a Form `errors` message first, then the field's `validate` or validity
    // message); the render function wraps it in the same icon and "Error:" layout. Before,
    // a bare <Field.Error /> rendered with no message at all.
    if (!hasContent) {
      return (
        <BaseField.Error
          ref={ref}
          data-slot="field-error"
          className={classes}
          match={match}
          {...props}
          render={(renderProps) => {
            const { children: message, ...rest } = renderProps as React.ComponentProps<"div">;
            return (
              <div {...rest}>
                {body(Array.isArray(message) && message.length > 1 ? list(message) : message)}
              </div>
            );
          }}
        />
      );
    }

    return (
      <BaseField.Error
        ref={ref}
        data-slot="field-error"
        className={classes}
        match={match}
        {...props}
      >
        {body(hasMultiple ? list(errors) : singleError)}
      </BaseField.Error>
    );
  },
);
Error.displayName = "Field.Error";

/* ----- Separator ----- */
interface FieldSeparatorProps extends React.ComponentPropsWithRef<"div"> {
  /** Optional inline text for the separator */
  label?: string;
}

const Separator = React.forwardRef<HTMLDivElement, FieldSeparatorProps>(
  ({ className, label, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="field-separator"
      className={mergeClassName(cn("flex items-center gap-3 py-2"), className)}
      {...props}
    >
      <div className="bg-border-default h-px flex-1" />
      {label && (
        <span className="text-fg-muted text-xs font-medium uppercase tracking-wide">{label}</span>
      )}
      <div className="bg-border-default h-px flex-1" />
    </div>
  ),
);
Separator.displayName = "Field.Separator";

/* ----- Character Count ----- */
interface FieldCharacterCountProps extends React.ComponentPropsWithRef<"span"> {
  /** Current character count */
  current: number;
  /** Maximum allowed characters */
  max: number;
}

const CharacterCount = React.forwardRef<HTMLSpanElement, FieldCharacterCountProps>(
  ({ className, current, max, ...props }, ref) => {
    const isOver = current > max;
    return (
      <span
        ref={ref}
        data-slot="field-character-count"
        aria-live="polite"
        aria-atomic="true"
        className={mergeClassName(
          cn("text-xs tabular-nums", isOver ? "text-danger font-medium" : "text-fg-muted"),
          className,
        )}
        {...props}
      >
        {current}/{max}
      </span>
    );
  },
);
CharacterCount.displayName = "Field.CharacterCount";

/* ----- Group ----- */
interface FieldGroupProps extends React.ComponentPropsWithRef<"div"> {
  /** Layout direction. "row" for inline checkbox/radio + label. "column" for stacking fields. */
  direction?: "row" | "column";
  /** Spacing between items (column direction only). */
  spacing?: "tight" | "default" | "loose";
}

const Group = React.forwardRef<HTMLDivElement, FieldGroupProps>(
  ({ className, direction = "column", spacing = "default", ...props }, ref) => (
    <div
      ref={ref}
      data-slot="field-group"
      role="group"
      className={mergeClassName(
        cn(
          "flex",
          direction === "column" && "flex-col",
          direction === "column" && spacing === "tight" && "gap-3",
          direction === "column" && spacing === "default" && "gap-4",
          direction === "column" && spacing === "loose" && "gap-6",
          direction === "row" && "items-center gap-[var(--sp-control-gap)]",
        ),
        className,
      )}
      {...props}
    />
  ),
);
Group.displayName = "Field.Group";

/* ----- Validity (pass-through) ----- */
const Validity = BaseField.Validity;

/* ----- Item (for checkbox/radio within field) ----- */
const Item = BaseField.Item;

// Parts for the server-safe namespace in ./Field (GEO-972). One named export
// each: a Server Component can't read properties off a client module.
export {
  Root as FieldRoot,
  Content as FieldContent,
  Label as FieldLabel,
  Description as FieldDescription,
  Warning as FieldWarning,
  Error as FieldError,
  CharacterCount as FieldCharacterCount,
  Separator as FieldSeparator,
  Group as FieldGroup,
  Validity as FieldValidity,
  Item as FieldItem,
};
