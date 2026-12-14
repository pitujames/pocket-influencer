import "server-only";
import { get, issueSignedToken, presignUrl } from "@vercel/blob";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { artifacts, channels, platformConnections, projects } from "@/db/schema";
import type { Platform } from "@/domain/platforms";
import { masterPlanSchema } from "@/domain/plan-schema";
import { mediaMatchesPlan } from "@/domain/media-approval";
import { publishingBundle } from "@/domain/publishing-source";
import {projectMediaPath} from "@/domain/video-renditions";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { refreshStoredToken, type OAuthPlatform, type StoredToken } from "./oauth";
import {parseDriveMediaPath} from "@/domain/media-storage";
import {driveMasterForPath,readDriveMaster,signedDriveMediaUrl} from "./drive-media";

const videoSchema = z.object({ pathname: z.string().min(1), contentType: z.string().default("video/mp4") });

export async function loadOwnedPublishContext(userId: string, projectId: string, platform: Platform) {
  const [owned] = await db.select({ project: projects, channelId: channels.id }).from(projects)
    .innerJoin(channels, and(eq(projects.channelId, channels.id), eq(channels.userId, userId)))
    .where(eq(projects.id, projectId)).limit(1);
  if (!owned) return null;
  const found = await db.select().from(artifacts).where(eq(artifacts.projectId, projectId)).orderBy(desc(artifacts.revision));
  const bundle=publishingBundle(found);
  const latestPlan=bundle?.source;
  const selected=bundle?.videos.find(item=>item.platform===platform);
  const video = videoSchema.safeParse(selected?.video?.payload);
  if (!bundle?.reviewed || !video.success) return null;
  if(!projectMediaPath(video.data.pathname,projectId,selected?.variant))return null;
  const contentPackage = bundle.plan.packages.find(item => item.platform === platform);
  if (!contentPackage) return null;
  const cover=found.find(item=>item.kind==="pinterest_cover"&&mediaMatchesPlan(item,latestPlan));
  const coverPathname=cover?.payload&&"pathname" in cover.payload&&typeof cover.payload.pathname==="string"?cover.payload.pathname:null;
  return { ...owned, plan: bundle.plan, sourceId:bundle.source.id,videoId:selected!.video!.id,copyId:bundle.copyId, video: video.data, contentPackage,coverPathname };
}

export async function connectedPlatformToken(channelId: string, platform: OAuthPlatform) {
  const [row] = await db.select().from(platformConnections).where(and(eq(platformConnections.channelId, channelId), eq(platformConnections.platform, platform))).limit(1);
  if (!row?.encryptedTokens || row.status !== "connected" || !row.externalAccountId) return null;
  let token: StoredToken;
  try { token = JSON.parse(decryptSecret(row.encryptedTokens)) as StoredToken; } catch { return null; }
  if (!token.accessToken) return null;
  if (token.expiresAt && Date.parse(token.expiresAt) <= Date.now() + 60_000) {
    const refreshed = await refreshStoredToken(platform, token);
    if (!refreshed) { await db.update(platformConnections).set({ status: "needs_attention" }).where(eq(platformConnections.id, row.id)); return null; }
    token = refreshed;
    await db.update(platformConnections).set({ encryptedTokens: encryptSecret(JSON.stringify(token)), verifiedAt: new Date() }).where(eq(platformConnections.id, row.id));
  }
  return { accessToken: token.accessToken, externalAccountId: row.externalAccountId, metadata: token.metadata, scopes:row.scopes };
}

export async function privateMedia(pathname: string) {
  const master=await driveMasterForPath(pathname);
  if(master){
    const response=await readDriveMaster(master);if(response.status!==200||!response.body)throw new Error("Drive master is unavailable.");
    return{statusCode:200 as const,stream:response.body,blob:{size:master.size,contentType:master.contentType}};
  }
  return get(pathname, { access: "private", useCache: false });
}

export async function temporaryMediaUrl(pathname: string) {
  if(await driveMasterForPath(pathname))return signedDriveMediaUrl(pathname);
  const validUntil = Date.now() + 2 * 60 * 60 * 1000;
  const signed = await issueSignedToken({ pathname, operations: ["get"], validUntil });
  return (await presignUrl(signed, { access: "private", operation: "get", pathname, validUntil, useCache: false })).presignedUrl;
}

export async function providerJson(response: Response) {
  const body = await response.text();
  let parsed: Record<string, unknown> = {};
  try { parsed = JSON.parse(body) as Record<string, unknown>; } catch { parsed = { raw: body }; }
  if (!response.ok) {
    const nested = parsed.error && typeof parsed.error === "object" ? parsed.error as Record<string, unknown> : null;
    throw new Error(typeof nested?.message === "string" ? nested.message : typeof parsed.message === "string" ? parsed.message : `Provider returned ${response.status}`);
  }
  return parsed;
}
