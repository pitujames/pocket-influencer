import {expect,it} from "vitest";
import {requestSignal} from "@/ai/request-signal";
it("cancels an active specialist when its enclosing request is cancelled",()=>{
  const parent=new AbortController();const child=requestSignal(30000,parent.signal);
  parent.abort();expect(child.aborted).toBe(true);
  expect(()=>requestSignal(30000,parent.signal)).toThrow();
});
