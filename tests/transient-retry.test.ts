import {it,expect,vi} from "vitest";
import {withTransientAIRetry} from "@/ai/transient-retry";
it("retries a brief server outage once without changing provider/model",async()=>{const operation=vi.fn().mockRejectedValueOnce({statusCode:503}).mockResolvedValue("same model");expect(await withTransientAIRetry(operation)).toBe("same model");expect(operation).toHaveBeenCalledTimes(2);});
it.each([401,403,429])("never retries access/quota/rate error %i",async statusCode=>{const operation=vi.fn().mockRejectedValue({statusCode});await expect(withTransientAIRetry(operation)).rejects.toEqual({statusCode});expect(operation).toHaveBeenCalledOnce();});
