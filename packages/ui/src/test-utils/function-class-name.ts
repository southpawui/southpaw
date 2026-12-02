import { expect, vi } from "vitest";

/* ============================================================
 * Function className checks (GEO-958)
 *
 * Base UI types `className` as `string | (state) => string`. A wrapper that merges it with
 * `cn()` drops the function without a word, so every wrapper gets a test that a function
 * className is called with the part's state and that its result reaches the DOM next to
 * Southpaw's own classes.
 * ============================================================ */

export const FUNCTION_CLASS = "sp-test-fn-class";

/** A className function that records the states it's called with and returns a marker class. */
export function functionClassName<State extends object = object>() {
  return vi.fn<(state: State) => string>(() => FUNCTION_CLASS);
}

/**
 * The function was called with a state containing `state` (when given), its result is on
 * `element`, and so is `base` (when given): the wrapper's own class, which must survive the merge.
 */
export function expectFunctionClassName<State extends object>(
  element: Element,
  fn: ReturnType<typeof functionClassName<State>>,
  { base, state }: { base?: string; state?: Partial<State> },
) {
  expect(fn).toHaveBeenCalled();
  if (state) {
    const states = fn.mock.calls.map(([called]) => called);
    expect(states).toContainEqual(expect.objectContaining(state as Record<string, unknown>));
  }
  expect(element).toHaveClass(FUNCTION_CLASS);
  if (base) expect(element).toHaveClass(base);
}
