import "server-only";
import {createHash,randomUUID} from "node:crypto";
import {and,eq,lt,ne,or,sql} from "drizzle-orm";
import {db} from "@/db/client";
import {channels,jobs,projects,publications} from "@/db/schema";
import {subscriptionMode} from "@/assistant/state";
import {ASSISTANT_MODE_MESSAGE} from "@/assistant/contracts";

type Failure={ok:false;error:string};
type LeaseInput={userId:string;scope:string;task:string;projectId?:string;expectedRevision?:number;blockAfterDelivery?:boolean};
// Longer than every bounded generation request (maximum 270 seconds). This is
// not a worker or retry scheduler: only a new creator request can reclaim it.
export const GENERATION_LEASE_MS=6*60_000;

/** Call after authorization and input checks. A unique database claim works
 * across tabs and server instances, unlike a component's disabled button. */
export async function withGenerationLease<T extends {ok:boolean}>(input:LeaseInput,work:()=>Promise<T>):Promise<T|Failure>{
  const key=`ai-work:${createHash("sha256").update(JSON.stringify([input.userId,input.scope])).digest("hex")}`;
  const token=randomUUID(),now=new Date();
  const claimInput={userId:input.userId,task:input.task,token};
  // Mode changes use this same lock. Either the API lease commits first and
  // prevents switching, or subscription mode commits first and blocks work.
  const attempt=await db.transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`brain:${input.userId}`},0))`);
    if(await subscriptionMode(input.userId,tx))return{blocked:true as const};
    const [claim]=await tx.insert(jobs).values({projectId:input.projectId,type:"ai_generation",status:"processing",idempotencyKey:key,input:claimInput,attempts:1,updatedAt:now})
      .onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:"processing",input:claimInput,output:null,error:null,attempts:sql`${jobs.attempts}+1`,updatedAt:now},
        setWhere:or(ne(jobs.status,"processing"),lt(jobs.updatedAt,new Date(now.getTime()-GENERATION_LEASE_MS)))})
      .returning({id:jobs.id});
    return{blocked:false as const,claim};
  });
  if(attempt.blocked)return{ok:false,error:ASSISTANT_MODE_MESSAGE};
  const {claim}=attempt;
  if(!claim)return{ok:false,error:"Your crew is already working on this project or channel in another request. Wait for it to finish, then refresh. No second AI request was started."};
  // The token fences finalization: a late old request cannot release a newer
  // claim. Store no prompts, provider credentials or model output in this job.
  const finish=async(ok:boolean)=>{
    await db.update(jobs).set({status:ok?"completed":"failed",output:{ok},error:ok?null:"Generation did not complete. Saved work is unchanged.",updatedAt:new Date()})
      .where(and(eq(jobs.id,claim.id),eq(jobs.input,claimInput),eq(jobs.status,"processing")));
  };
  try{
    if(await subscriptionMode(input.userId)){await finish(false);return{ok:false,error:ASSISTANT_MODE_MESSAGE};}
    // Re-read after the claim. A nearly simultaneous request might have read
    // an old project just before the previous generation committed its result.
    if(input.projectId){
      const [owned]=await db.select({revision:projects.revision}).from(projects)
        .innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,input.userId)))
        .where(eq(projects.id,input.projectId)).limit(1);
      if(!owned||(input.expectedRevision!==undefined&&owned.revision!==input.expectedRevision)){
        await finish(false);return{ok:false,error:"This project changed before your crew started. Refresh and review the latest saved work; no AI request was started."};
      }
      if(input.blockAfterDelivery){
        const posts=await db.select({status:publications.status}).from(publications).where(eq(publications.projectId,input.projectId));
        if(posts.some(post=>!["draft","failed"].includes(post.status))){await finish(false);return{ok:false,error:"Delivery has started for this project. Keep its approved release unchanged; create a new project for the next episode. No AI request was started."};}
      }
    }
    const result=await work();
    // The user's artifact may already have committed. Do not turn successful
    // saved work into a retry invitation if only lease bookkeeping fails.
    await finish(result.ok).catch(()=>{});return result;
  }catch(error){
    // A failed bookkeeping update must not hide the original failure. An
    // interrupted lease will expire; delivery claims use a separate mechanism.
    await finish(false).catch(()=>{});throw error;
  }
}
