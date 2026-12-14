import {and,eq} from "drizzle-orm";
import {get} from "@vercel/blob";
import {z} from "zod";
import {db} from "@/db/client";
import {artifacts,channels,jobs,projects} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
export async function GET(request:Request){
  const user=await currentUser();if(!user)return new Response(null,{status:401});
  const url=new URL(request.url),projectId=z.string().uuid().safeParse(url.searchParams.get("project")),jobId=z.string().uuid().safeParse(url.searchParams.get("job")),requestedPath=url.searchParams.get("path");
  if(!projectId.success||(!jobId.success&&!requestedPath))return new Response(null,{status:400});
  const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,projectId.data));if(!owned)return new Response(null,{status:404});
  let path:unknown;
  if(jobId.success){const [job]=await db.select().from(jobs).where(and(eq(jobs.id,jobId.data),eq(jobs.projectId,owned.id),eq(jobs.type,"release_story")));path=job?.output?.assetPathname;}
  else if(requestedPath&&requestedPath.length<=500&&requestedPath.startsWith(`story/${owned.id}/`)){
    const found=await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,owned.id),eq(artifacts.kind,"story_asset"),eq(artifacts.approved,true)));
    path=found.some(item=>item.payload&&"pathname" in item.payload&&item.payload.pathname===requestedPath)?requestedPath:null;
  }
  if(typeof path!=="string"||!path.startsWith(`story/${owned.id}/`))return new Response(null,{status:404});
  try{
    const media=await get(path,{access:"private",useCache:false});if(!media||media.statusCode!==200)return new Response(null,{status:404});
    return new Response(media.stream,{headers:{"Content-Type":"image/jpeg","Content-Disposition":requestedPath?"inline":"attachment; filename=approved-story.jpg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }catch{return Response.json({error:"Story download is temporarily unavailable. Your approved asset is unchanged; retry shortly."},{status:502});}
}
export const runtime="nodejs";
