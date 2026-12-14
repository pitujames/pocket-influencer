export const BATCH_PLATFORMS=["youtube","instagram","facebook","threads","pinterest"] as const;
export type BatchReceipt={platform:string;state:"published"|"private"|"processing"|"needs_review"|"failed";url?:string;message:string};
export type BatchInput={projectId:string;platforms:string[];privacy:"private"|"unlisted"|"public";boardId?:string;coverPathname?:string};
export async function sendReviewedBatch(input:BatchInput,send:(platform:string,body:Record<string,unknown>)=>Promise<{ok:boolean;body:{ok?:boolean;url?:string;status?:string;message?:string;error?:string;alreadyPublished?:boolean}}>):Promise<BatchReceipt[]>{
 if(!input.platforms.length||new Set(input.platforms).size!==input.platforms.length||input.platforms.some(item=>!BATCH_PLATFORMS.includes(item as typeof BATCH_PLATFORMS[number])))throw new Error("Review the supported destinations first.");
 if(input.platforms.includes("pinterest")&&(!input.boardId||!input.coverPathname))throw new Error("Choose a Pinterest board and prepare its cover first.");
 const results:BatchReceipt[]=[];
 for(const platform of input.platforms){try{const result=await send(platform,{projectId:input.projectId,privacy:input.privacy,...(platform==="pinterest"?{boardId:input.boardId,coverPathname:input.coverPathname}:{})});const b=result.body;
 if(!result.ok||b.ok===false){results.push({platform,state:"failed",message:b.error??"Not confirmed. Review this destination before retrying."});continue;}
 if(b.ok!==true){results.push({platform,state:"needs_review",message:"The server did not return a delivery receipt. Check this destination before retrying."});continue;}
 const state=b.status==="needs_review"?"needs_review":["processing","scheduled","uploading"].includes(b.status??"")?"processing":platform==="youtube"&&(input.privacy!=="public"||["uploaded_private","uploaded_unlisted"].includes(b.status??""))?"private":"published";
 results.push({platform,state,url:b.url,message:b.message??(state==="private"?"Upload confirmed; not a public post.":state==="published"?"Provider confirmed delivery.":"Check the saved destination status before any retry.")});
 }catch{results.push({platform,state:"needs_review",message:"Confirmation interrupted. Check the platform before retrying; no automatic retry was made."});}}
 return results;
}
