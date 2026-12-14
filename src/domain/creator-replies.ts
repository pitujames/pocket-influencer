/** Only provider-confirmed receipts identify a reply sent by this application.
 * Scope by platform: external IDs are not globally unique. Never match text. */
export function confirmedCreatorReplies(rows:Array<{status:string;output:unknown}>):Set<string>{
 const keys=new Set<string>();
 for(const row of rows){
  if(row.status!=="completed"||!row.output||typeof row.output!=="object")continue;
  const output=row.output as Record<string,unknown>;
  if(typeof output.platform==="string"&&typeof output.replyId==="string"&&output.replyId)keys.add(`${output.platform}:${output.replyId}`);
 }
 return keys;
}
