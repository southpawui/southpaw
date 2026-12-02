import { describe, it, expect } from "vitest";
import { cn } from "./cn";

describe("cn (GEO-958)", () => {
  it("merges with tailwind-merge, as before", () => {
    expect(cn("px-2 text-sm", false, undefined, "px-4")).toBe("text-sm px-4");
    expect(cn(["a", { b: true, c: false }])).toBe("a b");
  });

  it("rejects a function at the type level (a state-function className must use mergeClassName)", () => {
    const stateClassName = (state: { open: boolean }) => (state.open ? "open" : "closed");
    // @ts-expect-error: a function className would be dropped by clsx
    const merged = cn("base", stateClassName);
    // Runtime is unchanged: clsx ignores it, which is exactly why the type forbids it
    expect(merged).toBe("base");
  });
});
