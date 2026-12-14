import { afterEach, describe, expect, it, vi } from "vitest";
import { isAIProvider, resolveProviderModel, verifyProviderKey } from "../src/ai/providers";
afterEach(()=>vi.unstubAllGlobals());

describe("AI provider model resolution", () => {
  it("migrates retired 2.0 names but preserves supported legacy models", () => {
    expect(resolveProviderModel("google", "gemini-2.0-flash")).toBe("gemini-3.8-flash");
    expect(resolveProviderModel("google", "gemini-2.5-flash")).toBe("gemini-2.5-flash");
  });

  it("does not change another provider's selected model", () => {
    expect(resolveProviderModel("openai", "gpt-4o-mini")).toBe("gpt-4o-mini");
  });
  it("rejects inherited property names as providers",()=>{
    expect(isAIProvider("constructor")).toBe(false);
    expect(isAIProvider("toString")).toBe(false);
    expect(isAIProvider("groq")).toBe(true);
  });
  it("does not save an unavailable model after only an HTTP 200",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(Response.json({data:[{id:"available"}]}))));
    expect((await verifyProviderKey("groq","not-real","unavailable")).ok).toBe(false);
    expect(await verifyProviderKey("groq","not-real","available")).toEqual({ok:true,model:"available"});
  });
  it("rejects non-generation Google models",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockImplementation((url:string)=>Promise.resolve(Response.json(url.endsWith("/embedding")?{name:"models/embedding",supportedGenerationMethods:["embedContent"]}:{name:"models/writer",supportedGenerationMethods:["generateContent"]}))));
    expect((await verifyProviderKey("google","not-real","embedding")).ok).toBe(false);
    expect((await verifyProviderKey("google","not-real","models/writer")).ok).toBe(true);
  });
  it("checks the exact Google model without leaking the key in the URL",async()=>{
    const fetcher=vi.fn().mockResolvedValue(Response.json({name:"models/writer",supportedGenerationMethods:["generateContent"]}));
    vi.stubGlobal("fetch",fetcher);
    expect(await verifyProviderKey("google","test-secret","models/writer")).toEqual({ok:true,model:"writer"});
    expect(fetcher.mock.calls[0][0]).toBe("https://generativelanguage.googleapis.com/v1beta/models/writer");
    expect(fetcher.mock.calls[0][1].headers).toEqual({"x-goog-api-key":"test-secret"});
  });
});
