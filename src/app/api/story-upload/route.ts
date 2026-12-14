import {handleUpload,type HandleUploadBody} from "@vercel/blob/client";
import {and,eq} from "drizzle-orm";
import {NextResponse} from "next/server";
import {z} from "zod";
import {db} from "@/db/client";
import {artifacts,channels,projects} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {publishingBundle} from "@/domain/publishing-source";
import {storySchema} from "@/domain/release";
import {CONTENT_PLATFORMS} from "@/domain/platforms";

const payloadSchema=z.object({projectId:z.string().uuid(),sourceId:z.string().uuid(),videoId:z.string().uuid(),copyId:z.string().uuid().nullable(),platform:z.enum(CONTENT_PLATFORMS),headline:storySchema.shape.headline,message:storySchema.shape.message,brand:storySchema.shape.brand});
export async function POST(request:Request){
  try{
    const body=await request.json() as HandleUploadBody;
    const response=await handleUpload({request,body,onBeforeGenerateToken:async(pathname,clientPayload)=>{
      const user=await currentUser();if(!user)throw new Error("Sign in first.");
      const value=payloadSchema.parse(JSON.parse(clientPayload??"null"));
      const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,value.projectId));
      if(!owned||!pathname.startsWith(`story/${owned.id}/`)||!pathname.endsWith(".jpg"))throw new Error("Invalid Story path.");
      const bundle=publishingBundle(await db.select().from(artifacts).where(eq(artifacts.projectId,owned.id)));
      if(!bundle?.reviewed||bundle.source.id!==value.sourceId||bundle.video?.id!==value.videoId||bundle.copyId!==value.copyId)throw new Error("Review your current video and copy first.");
      return {allowedContentTypes:["image/jpeg"],maximumSizeInBytes:8*1024*1024,addRandomSuffix:true,tokenPayload:JSON.stringify(value)};
    },onUploadCompleted:async({blob,tokenPayload})=>{
      const value=payloadSchema.parse(JSON.parse(tokenPayload??"null"));
      if(!blob.pathname.startsWith(`story/${value.projectId}/`))throw new Error("Invalid Story path.");
      await db.transaction(async tx=>{
        await tx.select({id:projects.id}).from(projects).where(eq(projects.id,value.projectId)).for("update");
        const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,value.projectId));
        if(found.some(row=>row.kind==="story_asset"&&row.payload&&"pathname" in row.payload&&row.payload.pathname===blob.pathname))return;
        const bundle=publishingBundle(found);
        if(!bundle?.reviewed||bundle.source.id!==value.sourceId||bundle.video?.id!==value.videoId||bundle.copyId!==value.copyId)return;
        const revision=Math.max(0,...found.filter(row=>row.kind==="story_asset").map(row=>row.revision))+1;
        await tx.insert(artifacts).values({projectId:value.projectId,kind:"story_asset",revision,approved:true,payload:{...value,pathname:blob.pathname}});
      });
    }});
    return NextResponse.json(response);
  }catch{return NextResponse.json({error:"Story preparation failed. Refresh and check the current video and copy before retrying."},{status:400});}
}
export const runtime="nodejs";
