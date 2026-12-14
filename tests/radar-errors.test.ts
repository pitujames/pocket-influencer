import {describe,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {isUnavailableQuotaError} from "@/radar/team";
describe("Radar quota diagnosis",()=>{
  it("identifies zero model access instead of inviting repeated retries",()=>{
    expect(isUnavailableQuotaError(new Error("Quota exceeded for metric: generate_content_free_tier_requests, limit: 0, model: gemini-3.1-pro"))).toBe(true);
    expect(isUnavailableQuotaError(new Error("Model call failed",{cause:new Error("Quota limit: 0")}))).toBe(true);
  });
  it("does not confuse temporary exhaustion or overload with zero quota",()=>{
    expect(isUnavailableQuotaError(new Error("Quota exceeded, limit: 20. Retry in 30 seconds"))).toBe(false);
    expect(isUnavailableQuotaError(new Error("503 high demand"))).toBe(false);
  });
});
