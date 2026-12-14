import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import {storageAfterConfirmedPublication} from "@/data/storage-followup";
import { z } from "zod";
import {randomUUID} from "node:crypto";
import { db, databaseConfigured } from "@/db/client";
import { jobs, projects, publications } from "@/db/schema";
import { publishFacebook, publishInstagram, publishThreads,type MediaPublishProgress } from "@/integrations/meta-publish";
import { publishPinterestVideo } from "@/integrations/pinterest-publish";
import { connectedPlatformToken, loadOwnedPublishContext, temporaryMediaUrl } from "@/integrations/publish-context";
import type { OAuthPlatform } from "@/integrations/oauth";
import { currentUser } from "@/lib/current-user";
import { claimReviewedPublication } from "@/integrations/publish-claim";
import {sanitizeDeliveryError} from "@/domain/release";

const requestSchema = z.object({ projectId: z.string().uuid(), boardId: z.string().min(1).optional(), coverPathname: z.string().min(1).optional() });
const supported = new Set<OAuthPlatform>(["instagram", "facebook", "threads", "pinterest", "snapchat"]);

export async function POST(request: Request, { params }: { params: Promise<{ platform: string }> }) {
  if (!databaseConfigured) return NextResponse.json({ error: "Database is unavailable." }, { status: 503 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { platform: raw } = await params;
  if (!supported.has(raw as OAuthPlatform)) return NextResponse.json({ error: "Unsupported platform." }, { status: 404 });
  const platform = raw as OAuthPlatform;
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid publish request." }, { status: 400 });
  const context = await loadOwnedPublishContext(user.id, parsed.data.projectId, platform);
  if (!context) return NextResponse.json({ error: "Approve the plan and upload a final video first." }, { status: 409 });
  const connection = await connectedPlatformToken(context.channelId, platform);
  if (!connection) return NextResponse.json({ error: `Reconnect ${platform}; its publishing permission is unavailable.` }, { status: 409 });
  if (platform === "pinterest" && (!parsed.data.boardId || !parsed.data.coverPathname || !parsed.data.coverPathname.startsWith(`pinterest-cover/${context.project.id}/`))) return NextResponse.json({ error: "Choose a Pinterest board and upload a cover image first." }, { status: 409 });
  if(platform==="pinterest"&&parsed.data.coverPathname!==context.coverPathname)return NextResponse.json({error:"Upload a cover for the current approved plan before publishing."},{status:409});
  if (platform === "snapchat") return NextResponse.json({ error: "Snapchat publishing unlocks only after Public Profile API allowlisting and profile selection." }, { status: 409 });

  const claim=await claimReviewedPublication(context.project.id,platform,context.contentPackage,context.videoId);
  if(!claim.claimed)return claim.done?NextResponse.json({ok:true,url:claim.url,alreadyPublished:true}):NextResponse.json({error:claim.error},{status:409});
  let publishDispatched=false;
  let progress:MediaPublishProgress|undefined;
  const attemptId=randomUUID();
  try {
    await db.insert(jobs).values({id:attemptId,projectId:context.project.id,type:"publish_attempt",status:"running",idempotencyKey:`publish-attempt:${attemptId}`,input:{userId:user.id,platform,sourceId:context.sourceId,videoId:context.videoId,copyId:context.copyId},output:{phase:"preparing"}});
    const onProgress=async(value:MediaPublishProgress)=>{progress=value;await db.update(jobs).set({output:{...value,platform},updatedAt:new Date()}).where(eq(jobs.id,attemptId));if(value.postId)await db.update(publications).set({externalPostId:value.postId,externalUrl:platform==="facebook"?`https://www.facebook.com/${encodeURIComponent(value.postId)}`:null,updatedAt:new Date()}).where(and(eq(publications.projectId,context.project.id),eq(publications.platform,platform),eq(publications.status,"uploading")));};
    const mediaUrl = platform === "pinterest" ? "" : await temporaryMediaUrl(context.video.pathname);
    publishDispatched=true;
    const result = platform === "pinterest"
      ? await publishPinterestVideo({ accessToken: connection.accessToken, videoPathname: context.video.pathname, coverPathname: parsed.data.coverPathname!, boardId: parsed.data.boardId!, item: context.contentPackage })
      : platform === "instagram"
      ? await publishInstagram(connection.externalAccountId, connection.accessToken, mediaUrl, context.contentPackage,{onProgress})
      : platform === "facebook"
        ? await publishFacebook(connection.externalAccountId, connection.accessToken, mediaUrl, context.contentPackage,{onProgress})
        : await publishThreads(connection.externalAccountId, connection.accessToken, mediaUrl, context.contentPackage,{onProgress});
    await db.update(jobs).set({status:"completed",output:{...progress,postId:result.id,platform},updatedAt:new Date()}).where(eq(jobs.id,attemptId));
    await db.update(publications).set({ status: "published", externalPostId: result.id, externalUrl: result.url ?? null, publishedAt: new Date(), error: null, updatedAt: new Date() }).where(and(eq(publications.projectId, context.project.id), eq(publications.platform, platform)));
    await db.update(projects).set({ stage: "engage", nextAction: "Monitor real comments and performance", updatedAt: new Date() }).where(eq(projects.id, context.project.id));
    storageAfterConfirmedPublication(context.project.id);
    return NextResponse.json({ ok: true, url: result.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : `${platform} publish failed.`;
    // Creating/processing a video container does not publish it. Distinguish
    // that definite pre-publish failure from an uncertain public send.
    const mayBePublic=platform==="instagram"||platform==="threads"?progress?.phase==="publish_requested"||progress?.phase==="published":publishDispatched;
    const diagnostic=sanitizeDeliveryError(error);
    const safeMessage=mayBePublic?`Publish confirmation was interrupted. Check ${platform} before another attempt to avoid posting twice.`:`${platform} did not publish the video: ${diagnostic}`;
    await db.update(jobs).set({status:mayBePublic?"needs_review":"failed",error:diagnostic,output:{...progress,platform,phase:progress?.phase??"preparing"},updatedAt:new Date()}).where(eq(jobs.id,attemptId));
    await db.update(publications).set({ status: mayBePublic?"needs_review":"failed", error: safeMessage, updatedAt: new Date() }).where(and(eq(publications.projectId, context.project.id), eq(publications.platform, platform)));
    return NextResponse.json({ error: safeMessage }, { status: 502 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 300;
