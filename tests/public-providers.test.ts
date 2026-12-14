import {expect,it} from "vitest";
import {initialBrainSelection,PUBLIC_AI_PROVIDERS} from "@/ai/public-providers";
it("offers two public choices without silently changing an existing model",()=>{
  expect(PUBLIC_AI_PROVIDERS).toEqual(["google","openai"]);
  expect(initialBrainSelection([{provider:"openai",model:"my-existing-model",primary:true}])).toEqual({provider:"openai",model:"my-existing-model"});
  expect(initialBrainSelection([]).provider).toBe("google");
});
