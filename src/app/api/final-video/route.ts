import {NextResponse} from "next/server";
import {z} from "zod";
import {loadPublishWorkspace} from "@/data/publish";
import {currentUser} from "@/lib/current-user";
import {temporaryMediaUrl} from "@/integrations/publish-context";
import {CONTENT_PLATFORMS} from "@/domain/platforms";
import {projectMediaPath} from "@/domain/video-renditions";
import {parseDriveMediaPath} from "@/domain/media-storage";
import {driveMasterForPath,readDriveMaster} from "@/integrations/drive-media";

export async function GET(request:Request){
  const user=await currentUser();if(!user)return new Response(null,{status:401});
  const projectId=z.string().uuid().safeParse(new URL(request.url).searchParams.get("project"));if(!projectId.success)return new Response(null,{status:400});
  const rawPlatform=new URL(request.url).searchParams.get("platform");
  const platform=rawPlatform===null?null:z.enum(CONTENT_PLATFORMS).safeParse(rawPlatform);
  if(platform&&!platform.success)return new Response(null,{status:400});
  const workspace=await loadPublishWorkspace(projectId.data);
  const selected=platform?.success?workspace?.platformVideos.find(item=>item.platform===platform.data):null;
  const payload=platform?.success?selected?.video:workspace?.video;
  const path=payload&&typeof payload==="object"&&"pathname" in payload?payload.pathname:null;
  if(!projectMediaPath(path,projectId.data,Boolean(selected?.variant)))return new Response(null,{status:404});
  const range=request.headers.get("range");if(range&&!/^bytes=\d*-\d*$/.test(range))return new Response(null,{status:416});
  try{
    const master=await driveMasterForPath(path as string);if(master)return await readDriveMaster(master,range);
    const media=await fetch(await temporaryMediaUrl(path as string),{headers:range?{Range:range}:{},cache:"no-store",signal:AbortSignal.timeout(240_000)});
    if(![200,206,416].includes(media.status))return new Response(null,{status:502});
    const headers=new Headers({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"});
    for(const key of ["content-type","content-length","content-range","accept-ranges"])if(media.headers.has(key))headers.set(key,media.headers.get(key)!);
    return new Response(media.body,{status:media.status,headers});
  }catch{return NextResponse.json({error:"Video preview unavailable. The saved upload is unchanged."},{status:502});}
}
export const runtime="nodejs";
export const maxDuration=300;
