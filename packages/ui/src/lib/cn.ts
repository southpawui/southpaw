import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * A function argument is a type error (GEO-958). Base UI types `className` as
 * `string | (state) => string`, and clsx ignores functions, so `cn(…, className)` used to drop
 * a state-function className without a word. TypeScript didn't catch it, because clsx's
 * `ClassValue` includes `Record<string, any>`, which a function satisfies.
 *
 * Merge a consumer `className` with `mergeClassName` (or `resolveClassName` for a plain
 * element) from ./merge-class-name. Runtime behaviour is unchanged.
 */
type NotAFunction<T> = T extends (...args: never[]) => unknown ? never : T;

export function cn<T extends ClassValue[]>(...inputs: { [K in keyof T]: NotAFunction<T[K]> }) {
  return twMerge(clsx(inputs));
}
