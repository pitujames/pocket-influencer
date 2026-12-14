import {expect,it} from "vitest";
import {confirmedCreatorReplies} from "@/domain/creator-replies";
it("requires a completed receipt and keeps platform identities separate",()=>{
 const keys=confirmedCreatorReplies([{status:"completed",output:{platform:"instagram",replyId:"123"}},{status:"needs_review",output:{platform:"youtube",replyId:"456"}},{status:"completed",output:{platform:"facebook",containerId:"789"}}]);
 expect([...keys]).toEqual(["instagram:123"]);expect(keys.has("youtube:123")).toBe(false);
});
