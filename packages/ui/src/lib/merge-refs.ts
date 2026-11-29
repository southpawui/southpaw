import type * as React from "react";

/**
 * Combine several refs (callback or object) into one callback ref. Pure: safe to import from
 * server code.
 *
 * React 19: a callback ref may return a cleanup, which React then calls on detach instead of
 * calling the ref with null. The merged ref always returns one, which runs each ref's own
 * cleanup, or calls it with null (or clears `.current`) when it has none.
 *
 * Memoise the result in the component so React doesn't detach and reattach it on every render.
 */
export function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | ((node: T | null) => void) | undefined>
): React.RefCallback<T> {
  return (node) => {
    const cleanups: Array<() => void> = [];
    for (const ref of refs) {
      if (typeof ref === "function") {
        const cleanup = ref(node);
        cleanups.push(typeof cleanup === "function" ? cleanup : () => ref(null));
      } else if (ref) {
        (ref as React.MutableRefObject<T | null>).current = node;
        cleanups.push(() => {
          (ref as React.MutableRefObject<T | null>).current = null;
        });
      }
    }
    return () => cleanups.forEach((cleanup) => cleanup());
  };
}
