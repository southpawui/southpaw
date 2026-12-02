import * as React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { keepRenderClassName } from "./keep-render-class-name";
import { Button } from "../components/Button/Button";
import { expectFunctionClassName, functionClassName } from "../test-utils/function-class-name";

describe("keepRenderClassName (GEO-958)", () => {
  it("returns anything but an element with a function className as is", () => {
    const element = <button type="button" className="x" />;
    const fn = () => null;
    expect(keepRenderClassName(element)).toBe(element);
    expect(keepRenderClassName(fn)).toBe(fn);
    expect(keepRenderClassName(undefined)).toBeUndefined();
  });

  it("a styled part's render element keeps its function className, called with its own state", () => {
    const fn = functionClassName<{ disabled: boolean }>();
    render(
      <BaseTooltip.Root>
        <BaseTooltip.Trigger
          className="part-class"
          render={keepRenderClassName(<Button className={fn}>Save</Button>)}
        />
      </BaseTooltip.Root>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    // Button's own classes, the part's, and the function's result; no function source text
    expectFunctionClassName(button, fn, { base: "inline-flex", state: { disabled: false } });
    expect(button).toHaveClass("part-class");
    expect(button.className).not.toMatch(/=>|function/);
  });

  it("a function resolves conflicts as a string would: the part's classes win, as in Base UI", () => {
    const classesWith = (className: string | (() => string)) => {
      const { unmount } = render(
        <BaseTooltip.Root>
          <BaseTooltip.Trigger
            className="px-4"
            render={keepRenderClassName(<Button className={className}>Save</Button>)}
          />
        </BaseTooltip.Root>,
      );
      const classes = screen.getByRole("button", { name: "Save" }).className;
      unmount();
      return classes;
    };
    const asString = classesWith("px-8");
    const asFunction = classesWith(() => "px-8");
    // Base UI joins a string render-element className as "element part", so the part wins
    expect(asString).toMatch(/\bpx-4\b/);
    expect(asString).not.toMatch(/\bpx-8\b/);
    expect(asFunction).toBe(asString);
  });

  it("without it, Base UI stringifies the function (why this exists)", () => {
    render(
      <BaseTooltip.Root>
        <BaseTooltip.Trigger
          className="part-class"
          render={<Button className={() => "never-called"}>Save</Button>}
        />
      </BaseTooltip.Root>,
    );
    expect(screen.getByRole("button", { name: "Save" }).className).toMatch(/=>/);
  });
});
