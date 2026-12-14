import {expect,it,vi} from "vitest";
import {structuredRepairFeedback,withStructuredRepair} from "@/ai/structured-repair";
const malformed={name:"AI_NoObjectGeneratedError",cause:{name:"AI_TypeValidationError",value:{secret:"must never be copied"},cause:{issues:[{path:["engagement","matchSignals"],code:"too_small",message:"private generated text"}]}}};
it("retries structured output once with schema paths, without echoing payloads",async()=>{
 const ask=vi.fn().mockRejectedValueOnce(malformed).mockResolvedValueOnce({ok:true});
 expect(await withStructuredRepair(ask)).toEqual({ok:true});
 expect(ask).toHaveBeenCalledTimes(2);
 expect(ask.mock.calls[1][0]).toContain("engagement.matchSignals: too_small");
 expect(ask.mock.calls[1][0]).not.toContain("private generated text");
 expect(ask.mock.calls[1][0]).not.toContain("must never be copied");
});
it("does not retry provider rate limits, access failures, or unknown errors",async()=>{
 const limited={name:"AI_APICallError",statusCode:429};
 expect(structuredRepairFeedback(limited)).toBeNull();
 const ask=vi.fn().mockRejectedValue(limited);
 await expect(withStructuredRepair(ask)).rejects.toBe(limited);
 expect(ask).toHaveBeenCalledTimes(1);
});
it("never loops beyond the single repair attempt",async()=>{
 const ask=vi.fn().mockRejectedValue(malformed);
 await expect(withStructuredRepair(ask)).rejects.toBe(malformed);
 expect(ask).toHaveBeenCalledTimes(2);
});
