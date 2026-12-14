import {privateMedia} from "@/integrations/publish-context";
import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, databaseConfigured } from "@/db/client";
import { artifacts, channels, projects, publications } from "@/db/schema";
import { masterPlanSchema } from "@/domain/plan-schema";
import { googleConnection } from "@/integrations/google";
import { currentUser } from "@/lib/current-user";
import { youtubeSchedule } from "@/domain/publish-timing";
import { claimReviewedPublication } from "@/integrations/publish-claim";
import { mediaMatchesPlan } from "@/domain/media-approval";
import { publishingBundle } from "@/domain/publishing-source";
import {publishDescription} from "@/integrations/publish-caption";
import {youtubeDeliveryState,youtubeDeliveryMessage,type YouTubeStatus} from "@/domain/youtube-visibility";
import {sanitizeDeliveryError} from "@/domain/release";
import {projectMediaPath} from "@/domain/video-renditions";
import {storageAfterConfirmedPublication} from "@/data/storage-followup";

const requestSchema = z.object({ projectId: z.string().uuid(), privacy: z.enum(["private", "unlisted", "public"]).default("private"), publishAt:z.string().datetime({offset:true}).optional() });
const videoSchema = z.object({ pathname: z.string().min(1), contentType: z.string().default("video/mp4") });

async function errorText(response: Response) {
  const body = await response.text();
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string }; message?: string };
    return parsed.error?.message ?? parsed.message ?? `YouTube returned ${response.status}`;
  } catch {
    return `YouTube returned ${response.status}`;
  }
}

export async function POST(request: Request) {
  if (!databaseConfigured) return NextResponse.json({ error: "Database is unavailable." }, { status: 503 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsedRequest = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsedRequest.success) return NextResponse.json({ error: "Invalid publish request." }, { status: 400 });
  let publishAt:string|undefined;
  try{publishAt=youtubeSchedule(parsedRequest.data.publishAt);}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Invalid schedule"},{status:400});}

  const [owned] = await db.select({ project: projects, channelId: channels.id }).from(projects)
    .innerJoin(channels, and(eq(projects.channelId, channels.id), eq(channels.userId, user.id)))
    .where(eq(projects.id, parsedRequest.data.projectId)).limit(1);
  if (!owned) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const found = await db.select().from(artifacts).where(eq(artifacts.projectId, owned.project.id)).orderBy(desc(artifacts.revision));
  const bundle=publishingBundle(found);
  const planArtifact = bundle?.source;
  const selectedVideo=bundle?.videos.find(item=>item.platform==="youtube");
  const videoArtifact = selectedVideo?.video;
  const plan = masterPlanSchema.safeParse(planArtifact?.approved ? planArtifact.payload : null);
  const video = videoSchema.safeParse(videoArtifact?.payload);
  if (!bundle?.reviewed || !video.success) return NextResponse.json({ error: "Review and save your publishing copy, then confirm the final video upload." }, { status: 409 });
  const contentPackage = bundle.plan.packages.find(item => item.platform === "youtube");
  if (!contentPackage) return NextResponse.json({ error: "YouTube package is missing from the approved plan." }, { status: 409 });

  const google = await googleConnection(user.id);
  if (!google?.accessToken || !google.scope.includes("youtube.upload")) return NextResponse.json({ error: "Reconnect YouTube and allow upload permission." }, { status: 409 });

  if(!projectMediaPath(video.data.pathname,owned.project.id,selectedVideo?.variant))return NextResponse.json({error:"The reviewed video does not belong to this project's private media."},{status:409});
  const claim=await claimReviewedPublication(owned.project.id,"youtube",contentPackage,videoArtifact!.id);
  if(!claim.claimed)return claim.done?NextResponse.json({ok:true,url:claim.url,status:claim.status,message:youtubeDeliveryMessage(claim.status),scheduledFor:claim.scheduledFor,alreadyPublished:true}):NextResponse.json({error:claim.error},{status:409});

  let uploadDispatched=false;
  try {
    const media = await privateMedia(video.data.pathname);
    if (!media || media.statusCode !== 200) throw new Error("The final video could not be read from private storage.");
    const description = publishDescription(contentPackage);
    const metadata = { snippet: { title: contentPackage.title.slice(0, 100), description, tags: contentPackage.keywords.slice(0, 25), categoryId: "22" }, status: { privacyStatus: publishAt?"private":parsedRequest.data.privacy, selfDeclaredMadeForKids: false,...(publishAt?{publishAt}:{}) } };
    const initialize = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: { Authorization: `Bearer ${google.accessToken}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(media.blob.size), "X-Upload-Content-Type": media.blob.contentType || video.data.contentType },
      body: JSON.stringify(metadata),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    if (!initialize.ok) throw new Error(await errorText(initialize));
    const uploadUrl = initialize.headers.get("location");
    if (!uploadUrl) throw new Error("YouTube did not return an upload session.");
    uploadDispatched=true;
    const upload = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Length": String(media.blob.size), "Content-Type": media.blob.contentType || video.data.contentType },
      body: media.stream,
      // Node fetch requires duplex when forwarding a ReadableStream.
      duplex: "half",
      cache: "no-store",
      signal: AbortSignal.timeout(240_000),
    } as RequestInit & { duplex: "half" });
    if (!upload.ok) throw new Error(await errorText(upload));
    const result = await upload.json() as { id?: string;status?:YouTubeStatus };
    if (!result.id) throw new Error("YouTube accepted the upload but did not return a video ID.");
    const externalUrl = `https://www.youtube.com/watch?v=${result.id}`;
    const status=youtubeDeliveryState(result.status,publishAt),message=youtubeDeliveryMessage(status);
    await db.update(publications).set({status,scheduledFor:status==="scheduled"?new Date(publishAt!):null,externalPostId:result.id,externalUrl,publishedAt:status==="published"?new Date():null,error:status==="needs_review"?message:null,updatedAt:new Date()}).where(and(eq(publications.projectId,owned.project.id),eq(publications.platform,"youtube")));
    await db.update(projects).set({stage:status==="published"?"engage":"publish",nextAction:status==="published"?"Monitor real comments and performance":message,updatedAt:new Date()}).where(eq(projects.id,owned.project.id));
    if(status==="published")storageAfterConfirmedPublication(owned.project.id);
    return NextResponse.json({ok:true,url:externalUrl,status,message,scheduledFor:status==="scheduled"?publishAt:undefined});
  } catch (error) {
    const message = sanitizeDeliveryError(error);
    const safeMessage=uploadDispatched?"Upload confirmation was interrupted. Check YouTube Studio before another attempt to avoid posting twice.":message;
    await db.update(publications).set({ status: uploadDispatched?"needs_review":"failed", error: safeMessage, updatedAt: new Date() }).where(and(eq(publications.projectId, owned.project.id), eq(publications.platform, "youtube")));
    return NextResponse.json({ error: safeMessage }, { status: 502 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 300;
