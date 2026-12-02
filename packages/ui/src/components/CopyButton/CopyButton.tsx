"use client";

import * as React from "react";
import { CheckIcon, CopyIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button, type ButtonProps } from "../Button/Button";
import { Tooltip } from "../Tooltip/Tooltip";
import { VisuallyHidden } from "../VisuallyHidden/VisuallyHidden";
import { usePlatform } from "../Kbd/Kbd";
import { cn } from "../../lib/cn";
import { mergeClassName } from "../../lib/merge-class-name";
import {
  useCopyToClipboard,
  defaultCopyMessages,
  type CopyFormat,
  type CopyStatus,
} from "../../lib/use-copy-to-clipboard";

export {
  useCopyToClipboard,
  copyText,
  htmlToText,
  defaultCopyMessages,
} from "../../lib/use-copy-to-clipboard";
export type {
  CopyStatus,
  CopyFormat,
  UseCopyToClipboardOptions,
} from "../../lib/use-copy-to-clipboard";

// Bundlers statically replace `process.env.NODE_ENV`; declared locally so the
// library doesn't need Node types.
declare const process: { env: { NODE_ENV?: string } } | undefined;
const isDev = typeof process !== "undefined" && process.env.NODE_ENV !== "production";

/* ============================================================
 * CopyButton (GEO-978)
 *
 * Copies text and says so (George's GEO-966 decision, Primer / GitHub /
 * Mantine pattern):
 *
 * - icon-only by default: a ghost Button whose Tooltip is its name, with
 *   hidden `context` so it reads "Copy email";
 * - "Copied" only after the clipboard write succeeds. The icon swaps to a
 *   check in the success tone and the tooltip says "Copied", held open for
 *   `timeout` (2s; Escape dismisses it, WCAG 1.4.13);
 * - a failure shows "Copy failed" with a hint to copy by hand ("Select the
 *   text and press Ctrl+C", ⌘C on Mac), in the tooltip and the announcement;
 * - screen readers hear the result through the shared `lib/announce`;
 * - `label` shows the text in the button instead ("Copy" → "Copied"), with
 *   no tooltip.
 *
 * Copies `getValue()` (sync or async, with a loading state), else `value`,
 * else the `target` element (an input's value, else its text).
 * ============================================================ */

export interface CopyButtonLabels {
  copy: string;
  copied: string;
  copyFailed: string;
  /** The recovery hint after a failed copy, given the platform's shortcut ("⌘C" / "Ctrl+C"). */
  failedHint: (shortcut: string) => string;
}

export const defaultCopyButtonLabels: CopyButtonLabels = {
  copy: "Copy",
  copied: defaultCopyMessages.copied,
  copyFailed: defaultCopyMessages.failed,
  failedHint: (shortcut) => `Select the text and press ${shortcut}`,
};

export interface CopyButtonIcons {
  copy: React.ReactNode;
  copied: React.ReactNode;
  failed: React.ReactNode;
}

export interface CopyButtonProps extends Omit<
  ButtonProps,
  | "label"
  | "icon"
  | "iconPosition"
  | "srOnly"
  | "size"
  | "variant"
  | "color"
  | "children"
  | "value"
  | "onCopy"
> {
  /** The text to copy. */
  value?: string;
  /** Read the text when pressed: for lazy or fetched values. A Promise shows a loading state. */
  getValue?: () => string | Promise<string>;
  /** Copy from an element: a ref or an element id. An input's or textarea's value, else its text. */
  target?: React.RefObject<HTMLElement | null> | string;
  /** `text/html` copies rich text, with a plain-text fallback. Default `text/plain`. */
  format?: CopyFormat;
  /** Show the text in the button ("Copy" → "Copied") instead of an icon with a tooltip. */
  label?: boolean;
  /** What's being copied, added to the name: "Copy" + " email". Hidden from sight. */
  context?: string;
  /** How long "Copied" / "Copy failed" lasts, in ms. Default 2000. */
  timeout?: number;
  /** Called after each attempt with the text and whether it worked. */
  onCopy?: (text: string, ok: boolean) => void;
  /** Replace any of the icons. */
  icons?: Partial<CopyButtonIcons>;
  /** Translations. */
  labels?: Partial<CopyButtonLabels>;
  /** Button size. Default `md`. Icon-only stays square. */
  size?: "sm" | "md" | "lg";
  /** Default `ghost`. */
  variant?: "ghost" | "outline";
}

type Status = CopyStatus | "loading";

const iconOnlySize = {
  sm: "size-[var(--sp-control-height-sm)]",
  md: "size-[var(--sp-control-height)]",
  lg: "size-[var(--sp-control-height-lg)]",
} as const;

/** The target's text, or `null` when there's no such element (a typo, or a ref not attached yet). */
function readTarget(target: CopyButtonProps["target"]): string | null {
  const el =
    typeof target === "string"
      ? typeof document !== "undefined"
        ? document.getElementById(target)
        : null
      : (target?.current ?? null);
  if (!el) return null;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.value;
  return el.textContent ?? "";
}

export const CopyButton = React.forwardRef<HTMLButtonElement, CopyButtonProps>(
  (
    {
      value,
      getValue,
      target,
      format = "text/plain",
      label = false,
      context,
      timeout = 2000,
      onCopy,
      icons: iconsProp,
      labels: labelsProp,
      size = "md",
      variant = "ghost",
      disabled,
      className,
      onClick,
      ...props
    },
    ref,
  ) => {
    const labels = { ...defaultCopyButtonLabels, ...labelsProp };
    const platform = usePlatform();
    const shortcut = platform === "apple" ? "⌘C" : "Ctrl+C";
    const hint = labels.failedHint(shortcut);

    const { copy, fail, status: copyStatus } = useCopyToClipboard({ timeout, onCopy });
    const messages = { copied: labels.copied, failed: `${labels.copyFailed}. ${hint}` };
    const [loading, setLoading] = React.useState(false);
    const status: Status = loading ? "loading" : copyStatus;

    // Hover/focus opens the tooltip as usual; a result holds it open until it resets,
    // unless Escape dismissed it (WCAG 1.4.13: dismissible without moving).
    const [open, setOpen] = React.useState(false);
    const [dismissed, setDismissed] = React.useState(false);
    const showResult = (status === "copied" || status === "failed") && !dismissed;

    // Dev warning, once per mount: an icon-only button that only says "Copy"
    const warned = React.useRef(false);
    const unnamed = !label && !context && !props["aria-label"] && !props["aria-labelledby"];
    React.useEffect(() => {
      if (isDev && unnamed && !warned.current) {
        warned.current = true;
        console.warn(
          '[Southpaw] CopyButton: say what it copies, e.g. context="API key", so it reads "Copy API key".',
        );
      }
    }, [unnamed]);

    const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
      // Copied is settled feedback, not an action: a click (or Enter / Space) does nothing
      // until it goes back to idle. Not disabled: it keeps focus, its name and its tooltip.
      if (status === "copied") return;
      onClick?.(event as never);
      if (event.defaultPrevented) return;
      setDismissed(false);
      let text: string;
      if (getValue) {
        let result: string | Promise<string>;
        try {
          result = getValue();
        } catch {
          // A getValue that throws is a failed copy, not an uncaught error
          fail({ announce: messages });
          return;
        }
        if (result instanceof Promise) {
          setLoading(true);
          try {
            text = await result;
          } catch {
            // Fetching the value failed: report it like a failed copy
            setLoading(false);
            fail({ announce: messages });
            return;
          }
          setLoading(false);
        } else {
          text = result;
        }
      } else if (value !== undefined) {
        text = value;
      } else {
        const fromTarget = readTarget(target);
        if (fromTarget === null) {
          // Nothing to copy from: say so rather than "Copied" with an empty clipboard
          if (isDev) console.warn("[Southpaw] CopyButton: `target` doesn't match an element.");
          fail({ announce: messages });
          return;
        }
        text = fromTarget;
      }
      void copy(text, { format, announce: messages });
    };

    const icons: CopyButtonIcons = {
      copy: <CopyIcon aria-hidden="true" />,
      copied: <CheckIcon aria-hidden="true" weight="bold" />,
      failed: <WarningCircleIcon aria-hidden="true" />,
      ...iconsProp,
    };
    const icon =
      status === "copied" ? icons.copied : status === "failed" ? icons.failed : icons.copy;
    const text =
      status === "copied" ? labels.copied : status === "failed" ? labels.copyFailed : labels.copy;

    // Disabled or loading: no hover and a not-allowed / progress cursor
    const inert = Boolean(disabled) || status === "loading";

    const button = (
      <Button
        ref={ref}
        data-slot="copy-button"
        {...props}
        data-status={status}
        variant={variant}
        size={label ? size : "icon"}
        icon={icon}
        loading={status === "loading"}
        disabled={disabled}
        onClick={handleClick}
        // mergeClassName: Button's className may be a function of its state (GEO-958)
        className={mergeClassName(
          cn(
            !label && iconOnlySize[size],
            variant === "ghost" && "text-fg-muted",
            // Disabled and loading inherit Button's cursor and no-hover; only this text hover is ours
            variant === "ghost" && !inert && "hover:text-fg-default",
            // Copied: no hover, no press, a default cursor (nothing to do here)
            status === "copied" &&
              "text-success hover:text-success cursor-default hover:bg-transparent active:scale-100",
            status === "failed" && "text-danger hover:text-danger",
          ),
          className,
        )}
      >
        {label ? (
          <>
            {text}
            {(status === "idle" || status === "loading") && context ? (
              <VisuallyHidden> {context}</VisuallyHidden>
            ) : null}
          </>
        ) : null}
      </Button>
    );

    // With visible text, the text is the name. A tooltip appears only after a failed
    // copy, to show the recovery hint (decision 8a). Always wrapped, so the button
    // doesn't remount (and lose focus) when the copy fails.
    if (label) {
      return (
        <Tooltip.Root
          open={status === "failed" && !dismissed}
          onOpenChange={(next, details) => {
            if (!next && details.reason === "escape-key") setDismissed(true);
          }}
        >
          <Tooltip.Trigger render={button} />
          {/* Text only while failed: the trigger is described by this popup even when it's
              closed, so an idle button must not be described by the hint */}
          <Tooltip.Content variant="danger">{status === "failed" ? hint : null}</Tooltip.Content>
        </Tooltip.Root>
      );
    }

    return (
      <Tooltip.Root
        type="label"
        open={open || showResult}
        onOpenChange={(next, details) => {
          setOpen(next);
          if (!next && details.reason === "escape-key") setDismissed(true);
        }}
      >
        <Tooltip.Trigger render={button} />
        <Tooltip.Content variant={status === "failed" ? "danger" : "neutral"}>
          {/* One sentence, as the announcement says it */}
          {status === "failed" ? messages.failed : text}
          {(status === "idle" || status === "loading") && context ? (
            <VisuallyHidden> {context}</VisuallyHidden>
          ) : null}
        </Tooltip.Content>
      </Tooltip.Root>
    );
  },
);
CopyButton.displayName = "CopyButton";
