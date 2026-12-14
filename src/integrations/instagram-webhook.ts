import {createHmac,timingSafeEqual} from "node:crypto";
import {z} from "zod";
export function validInstagramSignature(raw:string,signature:string|null,secret:string|undefined){
  if(!secret||!signature||!/^sha256=[a-f0-9]{64}$/.test(signature))return false;
  const expected=Buffer.from(`sha256=${createHmac("sha256",secret).update(raw).digest("hex")}`),actual=Buffer.from(signature);
  return expected.length===actual.length&&timingSafeEqual(expected,actual);
}
const event=z.object({sender:z.object({id:z.string().regex(/^\d+$/)}),recipient:z.object({id:z.string().regex(/^\d+$/)}),timestamp:z.number().finite(),message:z.object({mid:z.string().min(1).max(300),text:z.string().max(1000).optional(),is_echo:z.boolean().optional()})});
export function inboundInstagramMessages(value:unknown){
  const parsed=z.object({object:z.literal("instagram"),entry:z.array(z.object({id:z.string(),messaging:z.array(z.unknown()).optional()})).max(100)}).safeParse(value);
  if(!parsed.success)return [];
  return parsed.data.entry.flatMap(entry=>(entry.messaging??[]).flatMap(raw=>{const result=event.safeParse(raw);return result.success&&!result.data.message.is_echo&&result.data.recipient.id===entry.id?[result.data]:[];}));
}
