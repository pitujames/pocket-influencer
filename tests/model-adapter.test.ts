import { expect, it, vi } from "vitest";
vi.mock("server-only",()=>({}));
import { createUserModel } from "@/ai/model";

it.each(["groq","openrouter","mistral","deepseek","xai"] as const)("uses Chat Completions for %s, not the Responses endpoint", provider=>{
  const model=createUserModel(provider,"test-key-not-real","test-model");
  expect(typeof model!=="string" && model.provider).toBe("openai.chat");
});
it("keeps native OpenAI on Responses",()=>{
  const model=createUserModel("openai","test-key-not-real","test-model");
  expect(typeof model!=="string" && model.provider).toBe("openai.responses");
});
