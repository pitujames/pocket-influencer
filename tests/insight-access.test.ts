import {expect,it} from "vitest";
import {insightAccessMessage} from "@/domain/insight-sync";
it("explains disabled comments and inaccessible posts without raw provider markup or identifiers",()=>{
 expect(insightAccessMessage(new Error('The video identified by <code>videoId</code> has disabled comments.'))).toContain("YouTube Studio");
 expect(insightAccessMessage(new Error("Unsupported get request. Object with ID 'private-id' does not exist"))).not.toContain("private-id");
 expect(insightAccessMessage(new Error('Failed access_token=secret <code>status</code>'))).not.toMatch(/secret|<code>/);
});
