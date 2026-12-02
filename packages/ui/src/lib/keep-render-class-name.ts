"use client";

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "./cn";

/* ============================================================
 * keepRenderClassName (GEO-958)
 *
 * A Base UI part given `render={<Button className={(state) => …} />}` clones that element
 * with mergeProps(partProps, element.props). Base UI merges className by string
 * concatenation, so when the part has classes of its own, a function className on the
 * element is turned into its source text in the class attribute. The element's own
 * component (Button, here) never gets to call it with its state.
 *
 * Southpaw renders `<Tooltip.Trigger render={<Button … />}>` everywhere (every icon-only
 * button has a Tooltip), so this wraps such an element in a render function. It merges the
 * props as Base UI does, and passes a className function that adds the part's resolved
 * classes after the element's own function (Base UI's order), for the element to call with
 * its state.
 * Anything else (no render, a render function, a string className) is returned as is.
 * ============================================================ */

type Render =
  React.ReactElement | ((props: Record<string, unknown>, state: never) => React.ReactNode);

export function keepRenderClassName<T extends Render | undefined>(render: T): T {
  if (!React.isValidElement(render)) return render;
  const element = render as React.ReactElement<{ className?: unknown }>;
  const elementClassName = element.props.className;
  if (typeof elementClassName !== "function") return render;

  const renderFn = (partProps: Record<string, unknown>) => {
    const { className: partClassName, ...rest } = partProps;
    const elementProps = { ...(element.props as Record<string, unknown>) };
    delete elementProps.className;
    const merged = mergeProps(rest, elementProps) as Record<string, unknown>;
    return React.cloneElement(element, {
      ...merged,
      // As Base UI's own render merge: the part's ref wins (it already includes the element's)
      ref: partProps.ref,
      // Element's classes first, then the part's: Base UI joins a string className the same
      // way, so in a conflict the part wins whichever form the element's className takes
      className: (state: unknown) =>
        cn(
          (elementClassName as (s: unknown) => string)(state),
          partClassName as string | undefined,
        ),
    } as Record<string, unknown>);
  };
  return renderFn as unknown as T;
}
