import * as React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { keepRenderClassName } from "./keep-render-class-name";
import { Button } from "../components/Button/Button";
import { Accordion } from "../components/Accordion/Accordion";
import { Collapsible } from "../components/Collapsible/Collapsible";
import { ContextMenu } from "../components/ContextMenu/ContextMenu";
import { Dialog } from "../components/Dialog/Dialog";
import { Drawer } from "../components/Drawer/Drawer";
import { Menu } from "../components/Menu/Menu";
import { Menubar } from "../components/Menubar/Menubar";
import { NavigationMenu } from "../components/NavigationMenu/NavigationMenu";
import { PreviewCard } from "../components/PreviewCard/PreviewCard";
import { Select } from "../components/Select/Select";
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

/*
 * Every styled part that takes `render` (George: "a"). Each one has classes of its own, so
 * before the fix Base UI joined `render={<Button className={fn} />}`'s function into the class
 * attribute as source text. Unstyled ones (Dialog, AlertDialog, Drawer and Popover triggers
 * and Close) pass the function through already.
 */
describe("styled triggers keep a render element's function className (GEO-958)", () => {
  const cases: Array<[string, (el: React.ReactElement) => React.ReactElement]> = [
    [
      "Accordion.Trigger",
      (el) => (
        <Accordion.Root>
          <Accordion.Item value="a">
            <Accordion.Trigger render={el} />
            <Accordion.Panel>Panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion.Root>
      ),
    ],
    [
      "Collapsible.Trigger",
      (el) => (
        <Collapsible.Root>
          <Collapsible.Trigger render={el} />
        </Collapsible.Root>
      ),
    ],
    [
      "ContextMenu.Trigger",
      (el) => (
        <ContextMenu.Root>
          <ContextMenu.Trigger render={el} />
        </ContextMenu.Root>
      ),
    ],
    [
      "Dialog.CloseButton",
      (el) => (
        <Dialog.Root>
          <Dialog.CloseButton render={el} />
        </Dialog.Root>
      ),
    ],
    [
      "Drawer.CloseButton",
      (el) => (
        <Drawer.Root>
          <Drawer.CloseButton render={el} />
        </Drawer.Root>
      ),
    ],
    [
      "Menu.Trigger",
      (el) => (
        <Menu.Root>
          <Menu.Trigger render={el} />
        </Menu.Root>
      ),
    ],
    [
      "Menu.SubmenuTrigger",
      (el) => (
        <Menu.Root defaultOpen>
          <Menu.Trigger>Open</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner>
              <Menu.Popup>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger render={el} />
                </Menu.SubmenuRoot>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ),
    ],
    [
      "Menubar.Trigger",
      (el) => (
        <Menubar aria-label="App">
          <Menubar.Menu>
            <Menubar.Trigger render={el} />
          </Menubar.Menu>
        </Menubar>
      ),
    ],
    [
      "NavigationMenu.Trigger",
      (el) => (
        <NavigationMenu.Root aria-label="Main" collapseBelow="never">
          <NavigationMenu.List>
            <NavigationMenu.Item value="a">
              <NavigationMenu.Trigger render={el} />
            </NavigationMenu.Item>
          </NavigationMenu.List>
        </NavigationMenu.Root>
      ),
    ],
    [
      "PreviewCard.Trigger",
      (el) => (
        <PreviewCard.Root>
          <PreviewCard.Trigger render={el} />
        </PreviewCard.Root>
      ),
    ],
    [
      "Select.Trigger",
      (el) => (
        <Select.Root>
          <Select.Trigger render={el} />
        </Select.Root>
      ),
    ],
  ];

  it.each(cases)("%s", (_name, make) => {
    const fn = functionClassName<{ disabled: boolean }>();
    render(make(<Button className={fn}>Target</Button>));
    const target = document.querySelector(".sp-test-fn-class, [class*='=>']") as HTMLElement | null;
    expect(target, "the element should carry the function's class").not.toBeNull();
    // Called and applied, not stringified. (No Button class or attribute is asserted: the
    // part's own classes, data-slot and data props win the merge, as intended.)
    expectFunctionClassName(target!, fn, { state: { disabled: false } });
    expect(target!.className).not.toMatch(/=>|function/);
  });
});
