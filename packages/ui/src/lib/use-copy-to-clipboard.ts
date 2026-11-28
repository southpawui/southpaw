"use client";

import * as React from "react";
import { announce as announceMessage } from "./announce";

/* ============================================================
 * useCopyToClipboard (GEO-966)
 *
 * Copies text and reports what happened (the Primer / GitHub / Mantine
 * pattern): the status is "copied" or "failed" for `timeout` ms (2s), then
 * back to "idle", so a button can swap to a check and "Copied" and back.
 * The result is also announced politely through the shared announcer
 * (`lib/announce`), not a live region of its own. No toast: too heavy for
 * an inline copy.
 *
 * Uses the async Clipboard API, falling back to `execCommand("copy")` where
 * it's missing (insecure origins, old WebViews).
 *
 * Public through CopyButton (GEO-978), for building your own copy UI.
 * `format: "text/html"` writes rich text with a plain-text fallback.
 * ============================================================ */

export type CopyStatus = "idle" | "copied" | "failed";
export type CopyFormat = "text/plain" | "text/html";

export interface UseCopyToClipboardOptions {
  /** How long "copied" / "failed" lasts before going back to "idle", in ms. Default 2000. */
  timeout?: number;
  /** Called after each attempt. */
  onCopy?: (text: string, ok: boolean) => void;
  /**
   * What screen readers hear after a copy, or `false` to stay quiet (when the
   * caller announces it some other way). Default "Copied" / "Copy failed".
   */
  announce?: { copied: string; failed: string } | false;
}

export const defaultCopyMessages = { copied: "Copied", failed: "Copy failed" };

function legacyCopy(text: string): boolean {
  if (typeof document === "undefined") return false;
  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.appendChild(el);
  el.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(el);
  return ok;
}

/** The text of an HTML string, for the plain-text half of an HTML copy. */
export function htmlToText(html: string): string {
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]*>/g, "");
  return new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";
}

/**
 * Copy text, or HTML with a plain-text fallback (`format: "text/html"`).
 * Returns whether it worked; never throws.
 */
export async function copyText(text: string, format: CopyFormat = "text/plain"): Promise<boolean> {
  if (format === "text/html") {
    const plain = htmlToText(text);
    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.write &&
        typeof ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([text], { type: "text/html" }),
            "text/plain": new Blob([plain], { type: "text/plain" }),
          }),
        ]);
        return true;
      }
    } catch {
      // Rich copy refused: fall back to the plain text below
    }
    return copyText(plain);
  }
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or not focused: try the fallback.
  }
  return legacyCopy(text);
}

export function useCopyToClipboard({
  timeout = 2000,
  onCopy,
  announce = defaultCopyMessages,
}: UseCopyToClipboardOptions = {}) {
  const [status, setStatus] = React.useState<CopyStatus>("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onCopyRef = React.useRef(onCopy);
  onCopyRef.current = onCopy;
  const announceRef = React.useRef(announce);
  announceRef.current = announce;

  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const copy = React.useCallback(
    async (
      text: string,
      options: {
        format?: CopyFormat;
        /** Per-call messages, e.g. a failure hint with the platform shortcut. */
        announce?: { copied: string; failed: string } | false;
      } = {},
    ) => {
      const ok = await copyText(text, options.format);
      onCopyRef.current?.(text, ok);
      // Unmounted while the clipboard was busy: no state, timer or announcement.
      if (!mounted.current) return ok;
      clearTimeout(timer.current);
      setStatus(ok ? "copied" : "failed");
      const messages = options.announce ?? announceRef.current;
      // Forced: a second copy within the announcer's 7s window must be heard too.
      if (messages) announceMessage(ok ? messages.copied : messages.failed, { force: true });
      timer.current = setTimeout(() => setStatus("idle"), timeout);
      return ok;
    },
    [timeout],
  );

  /** Report a failure without copying, e.g. when fetching the value failed. */
  const fail = React.useCallback(
    (options: { announce?: { copied: string; failed: string } | false } = {}) => {
      if (!mounted.current) return;
      clearTimeout(timer.current);
      setStatus("failed");
      const messages = options.announce ?? announceRef.current;
      if (messages) announceMessage(messages.failed, { force: true });
      timer.current = setTimeout(() => setStatus("idle"), timeout);
    },
    [timeout],
  );

  return { copy, fail, status };
}
