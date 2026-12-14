import "server-only";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import { resolveProviderModel, type AIProviderId } from "./providers";

const openAICompatible:Partial<Record<AIProviderId,string>>={openrouter:"https://openrouter.ai/api/v1",groq:"https://api.groq.com/openai/v1",mistral:"https://api.mistral.ai/v1",deepseek:"https://api.deepseek.com",xai:"https://api.x.ai/v1"};
export function createUserModel(provider:AIProviderId,apiKey:string,model:string):LanguageModel{
  const resolvedModel=resolveProviderModel(provider,model);
  if(provider==="google")return createGoogleGenerativeAI({apiKey})(resolvedModel);
  if(provider==="anthropic")return createAnthropic({apiKey})(resolvedModel);
  const baseURL=openAICompatible[provider];
  const client=createOpenAI({apiKey,...(baseURL?{baseURL}:{}),headers:provider==="openrouter"?{"HTTP-Referer":process.env.BETTER_AUTH_URL??"https://creatorcrew.app","X-Title":"CreatorCrew"}:undefined});
  // Compatible providers promise Chat Completions, not OpenAI's Responses API.
  return baseURL ? client.chat(resolvedModel) : client(resolvedModel);
}
