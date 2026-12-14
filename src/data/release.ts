import "server-only";
import {and,desc,eq,inArray} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,jobs,projects} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {publishingBundle} from "@/domain/publishing-source";
import {releaseFingerprint} from "@/integrations/release-context";
import {releaseApprovalSchema} from "@/domain/release";
import {isProjectId} from "@/domain/project-id";

export async function loadRelease(projectId?:string){
  if(!databaseConfigured||!isProjectId(projectId))return null;const user=await currentUser();if(!user)return null;
  const [owned]=await db.select({id:projects.id,brand:channels.name}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,projectId));if(!owned)return null;
  const found=await db.select().from(artifacts).where(eq(artifacts.projectId,projectId)).orderBy(desc(artifacts.revision));
  const bundle=publishingBundle(found);if(!bundle?.video)return null;
  const release=found.find(item=>item.kind==="release_approval");
  const config=releaseApprovalSchema.shape.destinations.safeParse(release?.payload&&"destinations" in release.payload?release.payload.destinations:null);
  const deliveries=await db.select().from(jobs).where(and(eq(jobs.projectId,projectId),inArray(jobs.type,["release_story","requested_link_dm"]))).orderBy(desc(jobs.createdAt)).limit(50);
  const [policy]=release?await db.select({status:jobs.status}).from(jobs).where(eq(jobs.idempotencyKey,`release-dm-policy:${release.id}`)):[];
  return {id:release?.id??null,brand:owned.brand,messagingActive:policy?.status==="enabled",ready:Boolean(release?.approved&&release.payload&&"fingerprint" in release.payload&&release.payload.fingerprint===releaseFingerprint(bundle)),destinations:config.success?config.data:[],deliveries:deliveries.map(job=>({id:job.id,type:job.type,status:job.status,platform:String(job.input.platform??"instagram"),error:job.error,updatedAt:job.updatedAt.toISOString(),output:job.output})),messagingReady:Boolean(process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN&&process.env.INSTAGRAM_APP_SECRET&&process.env.CREATOR_ENABLE_REQUESTED_DMS==="true"),storyPublishingEnabled:process.env.CREATOR_ENABLE_STORY_PUBLISHING==="true"};
}
