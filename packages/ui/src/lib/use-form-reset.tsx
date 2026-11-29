"use client";

import * as React from "react";

/* ============================================================
 * useFormResetKey (GEO-979)
 *
 * Base UI 1.9's Checkbox, CheckboxGroup, Switch, RadioGroup, NumberField and
 * Slider keep their value in React state, and Toggle mirrors its pressed state
 * in ours, behind hidden inputs. A form reset (`form.reset()`, a
 * `<button type="reset">`, or React 19 resetting the form after a successful
 * `action`) doesn't touch that state, so the control keeps showing its old
 * value while FormData says otherwise, or neither goes back to the default
 * (mui/base-ui#6206, #1346). Base UI has no reset hook.
 *
 * This returns a key that changes after each (uncancelled) reset of the
 * enclosing form. Put it on the Base UI root: it remounts, so an uncontrolled
 * control starts again from `defaultChecked` / `defaultValue` (like a native
 * one), and a controlled one re-renders its hidden input from the app's value
 * (FormData matches the screen again). A wrapper that keeps state of its own
 * (Toggle, Slider) resets it in `onReset`, which runs in the same batch.
 *
 * Remounting rather than lifting the state into our wrapper keeps Base UI in
 * charge. A group that owns its items' state (CheckboxGroup) remounts as a
 * whole and wraps its items in <FormResetOwner>, so an item inside doesn't
 * remount a second time.
 *
 * Focus: a remount replaces the focused node, which would drop focus to
 * <body> (e.g. Enter in a NumberField submits an action form, React resets it,
 * and a keyboard or screen-reader user loses their place). So if focus was in
 * the control, we note where (a path of child indices from the root) and focus
 * the same node in the new tree: the same radio or thumb, the NumberField's
 * input. If that node is gone (an editable Slider with fewer handles), the
 * nearest remaining ancestor's first focusable element gets it.
 *
 * `form` (Base UI's prop of that name) ties a control to a form it isn't inside, as the
 * form attribute does for a native control.
 * ============================================================ */

/** Inside a group that resets its items itself: the items' own reset is off. */
const FormResetOwnerContext = React.createContext(false);

export function FormResetOwner({ children }: { children?: React.ReactNode }) {
  return <FormResetOwnerContext.Provider value={true}>{children}</FormResetOwnerContext.Provider>;
}

const FOCUSABLE = 'input:not([type="hidden"]), button, select, textarea, a[href], [tabindex]';

function focusable(el: Element | null | undefined): el is HTMLElement | SVGElement {
  return (
    (el instanceof HTMLElement || el instanceof SVGElement) &&
    el.matches(FOCUSABLE) &&
    !el.matches(":disabled")
  );
}

/** Child indices from `root` down to `node` ([] when they're the same element). */
function pathTo(root: Element, node: Element): number[] | null {
  const path: number[] = [];
  let current: Element | null = node;
  while (current && current !== root) {
    const parent: Element | null = current.parentElement;
    if (!parent) return null;
    path.unshift(Array.prototype.indexOf.call(parent.children, current));
    current = parent;
  }
  return current === root ? path : null;
}

/** The node at `path`, or the first focusable inside the deepest ancestor that still exists. */
function resolve(root: Element, path: number[]): HTMLElement | SVGElement | null {
  let current: Element = root;
  for (const index of path) {
    const next = current.children[index];
    if (!next) break;
    current = next;
  }
  if (focusable(current)) return current;
  const inside = current.querySelector(FOCUSABLE);
  return focusable(inside) ? inside : null;
}

export interface FormResetOptions {
  /** Off: no listener (e.g. a Toggle without `name` isn't a form control). Default true. */
  enabled?: boolean;
  /**
   * The control's `form` prop: the id of a form it belongs to from outside it. Without one, the
   * enclosing form is used (a native control works the same way).
   */
  form?: string;
  /** Reset the wrapper's own state; runs in the same batch as the remount. */
  onReset?: () => void;
}

export function useFormResetKey<T extends Element>({
  enabled = true,
  form: formId,
  onReset,
}: FormResetOptions = {}): [key: number, ref: (element: T | null) => void] {
  const ownedByGroup = React.useContext(FormResetOwnerContext);
  const active = enabled && !ownedByGroup;
  const [key, setKey] = React.useState(0);
  const [element, setElement] = React.useState<T | null>(null);
  // Where focus was when the form reset, to restore it in the remounted tree.
  const focusPath = React.useRef<number[] | null>(null);
  const onResetRef = React.useRef(onReset);
  onResetRef.current = onReset;

  React.useEffect(() => {
    if (!active || !element) return;
    const owner = formId ? element.ownerDocument.getElementById(formId) : element.closest("form");
    if (!(owner instanceof HTMLFormElement)) return;
    const form = owner;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handleReset = (event: Event) => {
      if (event.target !== form) return;
      // The reset event fires before the form resets its controls, and can be cancelled:
      // check once the browser has finished.
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (event.defaultPrevented) return;
        const focused = element.ownerDocument.activeElement;
        focusPath.current = focused && element.contains(focused) ? pathTo(element, focused) : null;
        onResetRef.current?.();
        setKey((k) => k + 1);
      });
    };
    form.addEventListener("reset", handleReset);
    return () => {
      clearTimeout(timer);
      form.removeEventListener("reset", handleReset);
    };
  }, [element, active, formId]);

  // After the remount: the new root has arrived, put focus back where it was.
  React.useLayoutEffect(() => {
    const path = focusPath.current;
    if (!element || !path) return;
    focusPath.current = null;
    resolve(element, path)?.focus({ preventScroll: true });
  }, [element]);

  return [key, setElement];
}
