import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { artifacts, channels, jobs, projects } from "@/db/schema";
import { mediaMatchesPlan, uploadMatchesPlan } from "@/domain/media-approval";
import { currentUser } from "@/lib/current-user";
import { publishingSource } from "@/domain/publishing-source";
import {UploadValidationError,uploadFailureMessage} from "@/domain/upload-errors";

const payloadSchema = z.object({ projectId: z.string().uuid() });
const completionSchema=payloadSchema.extend({sourceArtifactId:z.string().uuid().optional()});

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const response = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await currentUser();
        if (!user) throw new UploadValidationError("Sign in required");
        const parsed = payloadSchema.safeParse(clientPayload ? JSON.parse(clientPayload) : null);
        if (!parsed.success) throw new UploadValidationError("Invalid project");
        const [owned] = await db.select({ id: projects.id }).from(projects)
          .innerJoin(channels, and(eq(projects.channelId, channels.id), eq(channels.userId, user.id)))
          .where(eq(projects.id, parsed.data.projectId)).limit(1);
        const found = owned ? await db.select({ id:artifacts.id, kind: artifacts.kind, approved: artifacts.approved, payload: artifacts.payload }).from(artifacts).where(eq(artifacts.projectId, owned.id)).orderBy(desc(artifacts.revision)) : [];
        const latestPlan=publishingSource(found);
        if (!owned || !latestPlan?.approved || !found.some(item => item.kind === "final_video" && mediaMatchesPlan(item, latestPlan))) throw new UploadValidationError("Approve the current plan and upload its final video first");
        if (!pathname.startsWith(`pinterest-cover/${owned.id}/`)) throw new UploadValidationError("Invalid cover path");
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 20 * 1024 * 1024,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({...parsed.data,sourceArtifactId:latestPlan.id}),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const parsed = completionSchema.parse(JSON.parse(tokenPayload ?? "{}"));
        if(!blob.pathname.startsWith(`pinterest-cover/${parsed.projectId}/`)||!["image/jpeg","image/png","image/webp"].includes(blob.contentType))throw new UploadValidationError("This upload does not match the project's cover path or file type.");
        await db.transaction(async tx => {
          await tx.select({id:projects.id}).from(projects).where(eq(projects.id,parsed.projectId)).for("update");
          const latestPlan=publishingSource(await tx.select().from(artifacts).where(eq(artifacts.projectId,parsed.projectId)).orderBy(desc(artifacts.revision)));
          const approved=uploadMatchesPlan(parsed.sourceArtifactId,latestPlan);
          const [claimed] = await tx.insert(jobs).values({
            projectId: parsed.projectId, type: "pinterest_cover_uploaded", status: "completed",
            idempotencyKey: `pinterest-cover:${blob.url}`, input: { pathname: blob.pathname }, output: { url: blob.url },
          }).onConflictDoNothing().returning({ id: jobs.id });
          if (!claimed) return;
          const [latest] = await tx.select({ revision: artifacts.revision }).from(artifacts)
            .where(and(eq(artifacts.projectId, parsed.projectId), eq(artifacts.kind, "pinterest_cover")))
            .orderBy(desc(artifacts.revision)).limit(1);
          await tx.insert(artifacts).values({
            projectId: parsed.projectId, kind: "pinterest_cover", revision: (latest?.revision ?? 0) + 1,
            payload: { pathname: blob.pathname, contentType: blob.contentType,sourceArtifactId:parsed.sourceArtifactId }, approved,
          });
        });
      },
    });
    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json({error:uploadFailureMessage(error,"Cover upload could not be confirmed. Your saved cover is unchanged; refresh before trying again.")},{status:400});
  }
}
