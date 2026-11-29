import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { mergeRefs } from "./merge-refs";

function Box({ refs }: { refs: Array<React.Ref<HTMLDivElement> | undefined> }) {
  const merged = React.useMemo(() => mergeRefs(...refs), [refs]);
  return <div ref={merged} data-testid="box" />;
}

describe("mergeRefs", () => {
  it("sets object refs and calls callback refs with the node", () => {
    const object = React.createRef<HTMLDivElement>();
    const callback = vi.fn();
    const { getByTestId } = render(<Box refs={[object, callback, undefined]} />);
    expect(object.current).toBe(getByTestId("box"));
    expect(callback).toHaveBeenCalledWith(getByTestId("box"));
  });

  it("on unmount: clears object refs and calls plain callback refs with null", () => {
    const object = React.createRef<HTMLDivElement>();
    const callback = vi.fn();
    const { unmount } = render(<Box refs={[object, callback]} />);
    unmount();
    expect(object.current).toBeNull();
    expect(callback).toHaveBeenLastCalledWith(null);
  });

  it("keeps a React 19 ref cleanup: runs it on unmount instead of calling the ref with null", () => {
    const cleanup = vi.fn();
    const callback = vi.fn(() => cleanup);
    const { unmount } = render(<Box refs={[callback]} />);
    expect(cleanup).not.toHaveBeenCalled();
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(callback).not.toHaveBeenCalledWith(null);
  });
});
