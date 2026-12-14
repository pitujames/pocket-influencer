import "server-only";
export const assistantEnabled = () => process.env.CREATOR_ASSISTANT_ENABLED === "true";
export function assistantPilotAllowed(email: string) {
  const emails=(process.env.CREATOR_ASSISTANT_PILOT_EMAILS??"").split(",").map(value=>value.trim().toLowerCase()).filter(Boolean);
  return assistantEnabled() && emails.includes(email.toLowerCase());
}
export function sameOrigin(request: Request) {
  return request.headers.get("origin") === new URL(request.url).origin;
}
export function privateJson(value: unknown, status=200) {
  return Response.json(value,{status,headers:{"Cache-Control":"private, no-store","Pragma":"no-cache","X-Content-Type-Options":"nosniff"}});
}
export async function boundedJson(request: Request, maximum=180_000):Promise<unknown> {
  if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw new Error("Send application/json.");
  if(Number(request.headers.get("content-length"))>maximum)throw new Error("Request is too large.");
  const reader=request.body?.getReader();if(!reader)throw new Error("JSON body is required.");
  const chunks:Uint8Array[]=[];let length=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>maximum){await reader.cancel();throw new Error("Request is too large.");}chunks.push(value);}}
  finally{reader.releaseLock();}
  try{return JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw new Error("Send a valid JSON object.");}
}
