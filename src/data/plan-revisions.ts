import "server-only";
import {and,desc,eq,sql} from "drizzle-orm";
import {db} from "@/db/client";
import {artifacts,projects,publications} from "@/db/schema";
import type {MasterPlan} from "@/domain/contracts";
import {channels} from "@/db/schema";
import {isDeepStrictEqual} from "node:util";

/** Call only after ownership authorization. The revision CAS serializes writers
 * without keeping a database transaction open during model generation. */
export async function savePlanRevision(input:{projectId:string;expectedRevision:number;artifactId:string;plan:MasterPlan;nextAction:string;idempotent?:boolean;assistantOwner?:{userId:string;channelId:string;dnaUpdatedAt:string}}) {
  return db.transaction(async tx=>{
    // Publication claims and upload callbacks use the same project lock. Check
    // after acquiring it so delivery cannot start while approval is invalidated.
    const [locked]=await tx.select({revision:projects.revision}).from(projects).where(eq(projects.id,input.projectId)).for("update");
    if(input.assistantOwner){
      const owner=input.assistantOwner;
      const [owned]=await tx.select({updatedAt:channels.updatedAt}).from(channels).innerJoin(projects,eq(projects.channelId,channels.id))
        .where(and(eq(channels.id,owner.channelId),eq(channels.userId,owner.userId),eq(projects.id,input.projectId))).for("update");
      if(!owned)return{ok:false as const,error:"This project is no longer in the authorized channel."};
      if(input.idempotent){
        const [saved]=await tx.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.id,input.artifactId),eq(artifacts.projectId,input.projectId))).limit(1);
        if(saved)return isDeepStrictEqual(saved.payload,input.plan)?{ok:true as const,artifactId:input.artifactId}:{ok:false as const,error:"This requestId already saved different content. Use a new requestId for a revised plan."};
      }
      if(owned.updatedAt.toISOString()!==owner.dnaUpdatedAt)return{ok:false as const,error:"Channel DNA changed. Read the current context and review the plan again."};
    }
    if(!locked||locked.revision!==input.expectedRevision)return {ok:false as const,error:"This project changed while your team was working. Refresh and review the latest plan; it was not overwritten."};
    const posts=await tx.select({status:publications.status}).from(publications).where(eq(publications.projectId,input.projectId));
    if(posts.some(post=>!["draft","failed"].includes(post.status)))return{ok:false as const,error:"Delivery has started for this project. Its approved plan and video are locked; create a new project for the next episode."};
    const [claimed]=await tx.update(projects).set({revision:sql`${projects.revision}+1`,title:input.plan.selectedTitle,stage:"plan",nextAction:input.nextAction,updatedAt:new Date()})
      .where(and(eq(projects.id,input.projectId),eq(projects.revision,input.expectedRevision))).returning({id:projects.id});
    if(!claimed)return {ok:false as const,error:"This project changed while your team was working. Refresh and review the latest plan; it was not overwritten."};
    const [latest]=await tx.select({revision:artifacts.revision}).from(artifacts).where(and(eq(artifacts.projectId,input.projectId),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);
    await tx.update(artifacts).set({approved:false}).where(and(eq(artifacts.projectId,input.projectId),eq(artifacts.kind,"master_plan")));
    await tx.insert(artifacts).values({id:input.artifactId,projectId:input.projectId,kind:"master_plan",revision:(latest?.revision??0)+1,payload:input.plan,approved:false});
    return {ok:true as const,artifactId:input.artifactId};
  });
}
