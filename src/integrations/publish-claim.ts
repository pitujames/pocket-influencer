import "server-only";
import {and,eq,inArray} from "drizzle-orm";
import {db} from "@/db/client";
import {publications,projects,artifacts} from "@/db/schema";
import {publishingBundle} from "@/domain/publishing-source";
import {isDeepStrictEqual} from "node:util";
import type {PlatformPackage} from "@/domain/contracts";
import {hasReleaseApproval} from "./release-context";

/** Atomic row claim: two tabs must never publish the same platform twice. */
export async function claimPublication(projectId:string,platform:string,contentPackage:PlatformPackage,executor:Pick<typeof db,"insert"|"select">=db){
  const [claimed]=await executor.insert(publications).values({projectId,platform,status:"uploading",package:contentPackage,error:null})
    .onConflictDoUpdate({target:[publications.projectId,publications.platform],
      set:{status:"uploading",package:contentPackage,error:null,updatedAt:new Date()},
      setWhere:inArray(publications.status,["draft","failed"]),
    }).returning({id:publications.id});
  if(claimed)return{claimed:true as const};
  const [existing]=await executor.select({status:publications.status,url:publications.externalUrl,scheduledFor:publications.scheduledFor}).from(publications)
    .where(and(eq(publications.projectId,projectId),eq(publications.platform,platform))).limit(1);
  if(existing&&["published","scheduled","uploaded_private","uploaded_unlisted","processing"].includes(existing.status))return{claimed:false as const,done:true as const,status:existing.status,url:existing.url,scheduledFor:existing.scheduledFor?.toISOString()};
  return{claimed:false as const,done:false as const,error:"This upload is already running or needs verification. Check the destination before retrying; no second upload was started."};
}

/** Serialize delivery with copy saves and video callbacks, then recheck the exact handoff. */
export async function claimReviewedPublication(projectId:string,platform:string,contentPackage:PlatformPackage,videoId:string){
  return db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,projectId)).for("update");
    const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,projectId));
    const bundle=publishingBundle(found);
    if(!bundle?.reviewed||bundle.videos.find(item=>item.platform===platform)?.video?.id!==videoId||!isDeepStrictEqual(bundle.plan.packages.find(item=>item.platform===platform),contentPackage))return {claimed:false as const,done:false as const,error:"Your video or approved copy changed. Refresh before publishing."};
    if(!hasReleaseApproval(bundle,found,platform))return {claimed:false as const,done:false as const,error:"Approve this destination in the current release for this exact video and copy before publishing."};
    return claimPublication(projectId,platform,contentPackage,tx);
  });
}
