import {z} from "zod";
import {CONTENT_PLATFORMS,type Platform} from "./platforms";

export type MediaArtifact={id:string;kind:string;revision?:number;approved:boolean;payload:unknown};
export const renditionTargetsSchema=z.array(z.enum(CONTENT_PLATFORMS)).min(1).max(6).refine(items=>new Set(items).size===items.length,"Choose each destination once.");
export const renditionUploadSchema=z.object({platforms:renditionTargetsSchema,label:z.string().trim().min(2).max(80),baseVideoArtifactId:z.string().uuid(),expectedRevision:z.number().int().nonnegative()}).strict();
export const videoRenditionSchema=z.object({
  sourceArtifactId:z.string().uuid(),baseVideoArtifactId:z.string().uuid(),platforms:renditionTargetsSchema,
  label:z.string().trim().min(2).max(80),mode:z.enum(["file","base"]),
  pathname:z.string().min(1).optional(),contentType:z.string().optional(),
}).superRefine((value,ctx)=>{if(value.mode==="file"&&!value.pathname)ctx.addIssue({code:"custom",path:["pathname"],message:"A rendition needs its own uploaded video."});});

export function projectMediaPath(path:unknown,projectId:string,variant=false){
  return typeof path==="string"&&path.startsWith(`${variant?"rendition":"final"}/${projectId}/`)&&!path.split("/").includes("..")&&!path.includes("\\");
}
export function mediaChangesLocked(posts:Array<{status:string}>,work:Array<{type:string;status:string}>=[]){
  return posts.some(post=>!["draft","failed"].includes(post.status))||work.some(job=>
      ["scheduled_publish","scheduled_release_v1"].includes(job.type)&&!["cancelled","failed"].includes(job.status)||
    ["release_story","requested_link_dm","publish_attempt"].includes(job.type)&&["running","processing","confirmed","needs_review","completed"].includes(job.status));
}

/** The base remains intact. Only explicit, source/base-bound selections override it. */
export function resolveVideoRenditions(found:MediaArtifact[],sourceId:string,base:MediaArtifact|undefined){
  const selections=found.filter(item=>item.kind==="video_rendition"&&item.approved).map(item=>({item,parsed:videoRenditionSchema.safeParse(item.payload)}))
    .filter(row=>row.parsed.success&&row.parsed.data.sourceArtifactId===sourceId&&row.parsed.data.baseVideoArtifactId===base?.id)
    .sort((a,b)=>(b.item.revision??0)-(a.item.revision??0));
  const videos=CONTENT_PLATFORMS.map(platform=>{
    const selection=selections.find(row=>row.parsed.success&&row.parsed.data.platforms.includes(platform));
    const value=selection?.parsed.success?selection.parsed.data:null;
    const video=value?.mode==="file"?selection!.item:base;
    return {platform,video,variant:Boolean(value?.mode==="file"),label:value?.mode==="file"?value.label:"Base final video"};
  });
  return {videos,renditionRevision:selections[0]?.item.revision??0,hasRenditionSelections:selections.length>0};
}
export type MediaDestination={platform:Platform;videoId:string|null;label:string;filename:string;variant:boolean};
export function destinationSummary(videos:ReturnType<typeof resolveVideoRenditions>["videos"]):MediaDestination[]{
  return videos.map(({platform,video,variant,label})=>({platform,videoId:video?.id??null,variant,label,filename:video?.payload&&typeof video.payload==="object"&&"pathname" in video.payload&&typeof video.payload.pathname==="string"?video.payload.pathname.split("/").at(-1)??"Video":"No video"}));
}
