/** Repair malformed structured output once. Do not retry API access/quota errors,
 * expose provider payloads, or relax the requested schema. */
export function structuredRepairFeedback(error:unknown):string|null {
  if(!error||typeof error!=="object"||!("name" in error)||error.name!=="AI_NoObjectGeneratedError")return null;
  const fields:string[]=[];
  let structured=false;
  for(let current:unknown=error,depth=0;current&&depth<6;depth++){
    if(typeof current!=="object")break;
    const item=current as Record<string,unknown>;
    if(item.name==="AI_TypeValidationError"||item.name==="AI_JSONParseError")structured=true;
    if(Array.isArray(item.issues))for(const raw of item.issues.slice(0,12)){
      if(!raw||typeof raw!=="object")continue;
      const issue=raw as Record<string,unknown>;
      const path=Array.isArray(issue.path)?issue.path.map(part=>String(part).replace(/[^\w-]/g,"").slice(0,60)).join("."):"root";
      const code=typeof issue.code==="string"?issue.code.replace(/[^\w-]/g,""):"invalid";
      fields.push(`${path||"root"}: ${code}`);
    }
    current=item.cause;
  }
  if(!structured)return null;
  return `FORMAT REPAIR: The previous response did not match the requested JSON schema. Return a complete JSON object matching every required field, enum, array length and value bound. Preserve the creator's facts. Do not return markdown or explanations.${fields.length?` Correct these schema paths: ${fields.join("; ")}.`:""}`;
}

export async function withStructuredRepair<T>(ask:(feedback:string)=>Promise<T>):Promise<T>{
  try{return await ask("");}
  catch(error){
    const feedback=structuredRepairFeedback(error);
    if(!feedback)throw error;
    return ask(feedback);
  }
}
