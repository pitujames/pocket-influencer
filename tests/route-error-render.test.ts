import {afterEach,it,expect,vi} from "vitest";
import {Children,createElement,isValidElement,type ReactNode} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ErrorBoundary from "@/app/error";

afterEach(()=>vi.unstubAllGlobals());
const walk=(node:ReactNode):any[]=>Children.toArray(node).flatMap(item=>isValidElement(item)?[item,...walk((item.props as {children?:ReactNode}).children)]:[]);
it("uses the installed Next retry prop to refetch rather than only clearing stale error state",()=>{
  const retry=vi.fn(),reload=vi.fn();vi.stubGlobal("window",{location:{reload}});
  const page=ErrorBoundary({error:new Error("test-only private provider details"),retry});
  const buttons=walk(page).filter(item=>item.type==="button");
  expect(retry).not.toHaveBeenCalled();expect(reload).not.toHaveBeenCalled();
  buttons.find(item=>Children.toArray(item.props.children).includes("Try again")).props.onClick();
  expect(retry).toHaveBeenCalledTimes(1);expect(reload).not.toHaveBeenCalled();
  buttons.find(item=>item.props.children==="Reload page").props.onClick();
  expect(reload).toHaveBeenCalledTimes(1);expect(retry).toHaveBeenCalledTimes(1);
});
it("protects interrupted sends, unsaved text and raw error privacy without inventing an auth problem",()=>{
  const html=renderToStaticMarkup(createElement(ErrorBoundary,{error:new Error("test-only-private-key-value"),retry:vi.fn()}));
  expect(html).toContain("check its saved result");expect(html).toContain("Reloading may discard unsaved form text");
  expect(html).toContain("not a reason to reconnect");expect(html).toContain('href="/projects"');
  expect(html).not.toContain("test-only-private-key-value");expect(html).not.toContain("Your work is still safe");
});
