import { handleUpload,type HandleUploadBody } from "@vercel/blob/client";
import { and,desc,eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { artifacts,channels,jobs,projects,publications } from "@/db/schema";
import { publishingSource,publishingBundle } from "@/domain/publishing-source";
import {mediaChangesLocked,projectMediaPath,renditionUploadSchema} from "@/domain/video-renditions";
import { uploadMatchesPlan } from "@/domain/media-approval";
import { currentUser } from "@/lib/current-user";
import {UploadValidationError,uploadFailureMessage} from "@/domain/upload-errors";

const payloadSchema=z.object({projectId:z.string().uuid(),rendition:renditionUploadSchema.optional()}).strict();
const completionSchema=payloadSchema.extend({sourceArtifactId:z.string().uuid().optional()});
export async function POST(request:Request){
  try{
    const body=(await request.json()) as HandleUploadBody;
    const response=await handleUpload({request,body,
      onBeforeGenerateToken:async(pathname,clientPayload)=>{
        const user=await currentUser();if(!user)throw new UploadValidationError("Sign in required");
        const parsed=payloadSchema.safeParse(clientPayload?JSON.parse(clientPayload):null);if(!parsed.success)throw new UploadValidationError("Invalid project");
        const[owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);
        const found=owned?await db.select().from(artifacts).where(eq(artifacts.projectId,owned.id)):[];
        const latestPlan=publishingSource(found),bundle=publishingBundle(found);
        const posts=owned?await db.select({status:publications.status}).from(publications).where(eq(publications.projectId,owned.id)):[];
        const work=owned?await db.select({type:jobs.type,status:jobs.status}).from(jobs).where(eq(jobs.projectId,owned.id)):[];
        if(mediaChangesLocked(posts,work))throw new UploadValidationError("Delivery or scheduling has started. Video versions are locked for this project; create a new project for another release.");
        if(!owned||!latestPlan?.approved||!projectMediaPath(pathname,owned.id,Boolean(parsed.data.rendition)))throw new UploadValidationError("Approve this project's latest plan before upload");
        if(parsed.data.rendition&&(!bundle?.video||bundle.video.id!==parsed.data.rendition.baseVideoArtifactId||bundle.renditionRevision!==parsed.data.rendition.expectedRevision))throw new UploadValidationError("The base video or destination versions changed. Refresh before uploading a rendition.");
        return{allowedContentTypes:["video/mp4","video/quicktime","video/webm"],maximumSizeInBytes:2*1024*1024*1024,addRandomSuffix:true,tokenPayload:JSON.stringify({...parsed.data,sourceArtifactId:latestPlan.id})};
      },
      onUploadCompleted:async({blob,tokenPayload})=>{
        const parsed=completionSchema.parse(JSON.parse(tokenPayload??"{}"));
        if(!projectMediaPath(blob.pathname,parsed.projectId,Boolean(parsed.rendition))||!["video/mp4","video/quicktime","video/webm"].includes(blob.contentType))throw new UploadValidationError("This upload does not match the project's video path or file type.");
        await db.transaction(async tx=>{
          await tx.select({id:projects.id}).from(projects).where(eq(projects.id,parsed.projectId)).for("update");
          const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,parsed.projectId));
          const latestPlan=publishingSource(found),bundle=publishingBundle(found);
          const posts=await tx.select({status:publications.status}).from(publications).where(eq(publications.projectId,parsed.projectId));
          const work=await tx.select({type:jobs.type,status:jobs.status}).from(jobs).where(eq(jobs.projectId,parsed.projectId));
          const bindingMatches=!parsed.rendition||Boolean(bundle?.video&&bundle.video.id===parsed.rendition.baseVideoArtifactId&&bundle.renditionRevision===parsed.rendition.expectedRevision);
          const approved=uploadMatchesPlan(parsed.sourceArtifactId,latestPlan)&&!mediaChangesLocked(posts,work)&&bindingMatches;
          const[claimed]=await tx.insert(jobs).values({projectId:parsed.projectId,type:"video_upload_completed",status:"completed",idempotencyKey:`video:${blob.url}`,input:{pathname:blob.pathname},output:{url:blob.url}}).onConflictDoNothing().returning({id:jobs.id});if(!claimed)return;
          const kind=parsed.rendition?"video_rendition":"final_video";
          const[latest]=await tx.select({revision:artifacts.revision}).from(artifacts).where(and(eq(artifacts.projectId,parsed.projectId),eq(artifacts.kind,kind))).orderBy(desc(artifacts.revision)).limit(1);
          await tx.insert(artifacts).values({projectId:parsed.projectId,kind,revision:(latest?.revision??0)+1,payload:{url:blob.url,downloadUrl:blob.downloadUrl,pathname:blob.pathname,contentType:blob.contentType,sourceArtifactId:parsed.sourceArtifactId,...(parsed.rendition?{baseVideoArtifactId:parsed.rendition.baseVideoArtifactId,platforms:parsed.rendition.platforms,label:parsed.rendition.label,mode:"file"}:{}),...(!approved?{bindingError:"Upload preserved but not activated: delivery, base video, source or destination versions changed."}:{})},approved});
          if(approved)await tx.update(projects).set({stage:"publish",nextAction:parsed.rendition?"Review destination video versions and approve the complete release again":"Review native packages and connect publishing accounts",updatedAt:new Date()}).where(eq(projects.id,parsed.projectId));
        });
      }
    });
    return NextResponse.json(response);
  }catch(error){return NextResponse.json({error:uploadFailureMessage(error,"Video upload could not be confirmed. Your saved video is unchanged; refresh before trying again.")},{status:400})}
}
