import {createHmac} from "node:crypto";
import {it,expect} from "vitest";
import {validInstagramSignature,inboundInstagramMessages} from "@/integrations/instagram-webhook";
it("authenticates raw bytes before accepting webhook events",()=>{
 const raw='{"object":"instagram"}',secret="test-only-secret",signature=`sha256=${createHmac("sha256",secret).update(raw).digest("hex")}`;
 expect(validInstagramSignature(raw,signature,secret)).toBe(true);
 expect(validInstagramSignature(raw+" ",signature,secret)).toBe(false);
 expect(validInstagramSignature(raw,signature,undefined)).toBe(false);
 expect(validInstagramSignature(raw,"sha256=bad",secret)).toBe(false);
});
it("filters echoes, wrong recipient accounts, and malformed events",()=>{
 const event={sender:{id:"1"},recipient:{id:"2"},timestamp:Date.now(),message:{mid:"m",text:"link"}};
 const payload={object:"instagram",entry:[{id:"2",messaging:[event,{...event,message:{...event.message,is_echo:true}},{...event,recipient:{id:"3"}},{sender:{id:"1"}}]}]};
 expect(inboundInstagramMessages(payload)).toEqual([event]);
 expect(inboundInstagramMessages({object:"page",entry:[]})).toEqual([]);
});
