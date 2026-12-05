"use client";

import * as React from "react";

/**
 * GEO-994: how a Field.Label is tied to its control.
 *
 * - `native`: a `<label for>` on a labelable control (Input, Select, NumberField, Combobox…).
 * - `group`: the control is a group (RadioGroup, CheckboxGroup, ToggleGroup). It registers a
 *   `null` control id, so the label has no `for`, isn't a `<label>`, and names the group
 *   through `aria-labelledby` (Mantine, React Aria; APG radio group and toolbar).
 * - `orphan`: nothing in the Field is labelable, e.g. a lone Toggle or Button. The label isn't
 *   a `<label>`, and those controls take it in `aria-labelledby` next to their own text.
 */
export type FieldLabelMode = "native" | "group" | "orphan";

/** The id of the Field.Label when its Field has no labelable control (`orphan`). */
export const FieldOrphanLabelContext = React.createContext<string | undefined>(undefined);
export const SetFieldOrphanLabelContext = React.createContext<
  ((id: string | undefined) => void) | null
>(null);

/** Elements a `<label for>` can point at (HTML: labelable elements, minus hidden inputs). */
export function isLabelable(el: Element): boolean {
  return el.matches("button, input:not([type=hidden]), meter, output, progress, select, textarea");
}

/**
 * For a Toggle or Button that is the only control in a Field (GEO-994, decision 4a): no `for`,
 * and `aria-labelledby="<field label> <itself>"`, so the name is the Field label followed by
 * the control's own text ("Text style Bold"). A consumer's `aria-labelledby` wins.
 */
export function useFieldOrphanLabelledBy(
  id: string | undefined,
  ariaLabelledBy: string | undefined,
): { id: string | undefined; "aria-labelledby": string | undefined } {
  const orphan = React.useContext(FieldOrphanLabelContext);
  const ownId = React.useId();
  if (!orphan || ariaLabelledBy) return { id, "aria-labelledby": ariaLabelledBy };
  const selfId = id ?? ownId;
  return { id: selfId, "aria-labelledby": `${orphan} ${selfId}` };
}

const ITEM = "[role=radio], [role=checkbox], [role=switch], button, [tabindex]";

function enabled(el: Element) {
  return !el.matches(":disabled, [aria-disabled=true], [data-disabled], [aria-hidden=true]");
}

/**
 * Clicking a group label focuses the group's current tab stop: the checked or pressed item,
 * else the roving tab stop, else the first enabled item (Chakra/Zag, decision 2a). For an
 * orphan label, the control itself. Returns whether something was focused.
 */
export function focusLabelledControl(label: HTMLElement): boolean {
  const labelId = label.id;
  if (!labelId) return false;
  const scope: ParentNode = label.closest("[data-slot=field]") ?? label.ownerDocument;
  // Not a CSS attribute selector: ids from useId can hold characters that need escaping
  const owner = Array.from(scope.querySelectorAll<HTMLElement>("[aria-labelledby]")).find((el) =>
    (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).includes(labelId),
  );
  if (!owner) return false;
  const candidates = owner.matches(ITEM)
    ? [owner]
    : Array.from(owner.querySelectorAll<HTMLElement>(ITEM)).filter(
        (el) => !(el instanceof HTMLInputElement),
      );
  const usable = candidates.filter(enabled);
  const target =
    usable.find((el) =>
      el.matches("[aria-checked=true], [aria-pressed=true], [data-checked], [data-pressed]"),
    ) ??
    usable.find((el) => el.getAttribute("tabindex") === "0") ??
    usable.find((el) => el.getAttribute("tabindex") !== "-1") ??
    usable[0];
  if (!target) return false;
  // focusVisible: the ring shows, as it would after Tab (Base UI does the same for labels)
  target.focus({ focusVisible: true } as FocusOptions);
  return true;
}
