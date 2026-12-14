import {describe,it,expect} from "vitest";
import {classifyAIFailure,aiFailureMessage} from "@/ai/failures";
describe("safe actionable AI failures",()=>{
  it("distinguishes exhausted credits from temporary rate limits",()=>{
    expect(classifyAIFailure({statusCode:429,responseBody:'{"error":{"code":"insufficient_quota"}}'})).toBe("quota");
    expect(classifyAIFailure({statusCode:429,responseBody:'{"error":{"code":"rate_limit_exceeded"}}'})).toBe("rate_limit");
  });
  it("handles wrapped errors without returning provider bodies",()=>{
    const error={cause:{statusCode:401,message:"secret request content"}};
    expect(classifyAIFailure(error)).toBe("credentials");expect(aiFailureMessage(error)).not.toContain("secret request");
    expect(classifyAIFailure(new Error("The quota limit: 0"))).toBe("quota");
  });
});
