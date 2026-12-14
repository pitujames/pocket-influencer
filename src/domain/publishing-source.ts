import { z } from "zod";
import { masterPlanSchema } from "./plan-schema";
import { mediaMatchesPlan } from "./media-approval";
import { CONTENT_PLATFORMS } from "./platforms";
import type { MasterPlan, PlatformPackage } from "./contracts";
import {peopleSchema} from "./release";
import {publishCaption} from "@/integrations/publish-caption";
import {resolveVideoRenditions} from "./video-renditions";

export const directBriefSchema = z.object({ title:z.string().trim().min(3).max(100), description:z.string().trim().min(20).max(6000), language:z.string().min(2).max(80) });
export const publishPackageSchema = z.object({
  platform:z.enum(CONTENT_PLATFORMS), title:z.string().trim().min(1).max(100), hook:z.string().max(500),
  caption:z.string().trim().min(1).max(2000), description:z.string().max(4500).optional(),
  keywords:z.array(z.string().max(80)).max(25), hashtags:z.array(z.string().regex(/^[\p{L}\p{N}_]+$/u,"Use hashtags without spaces or #").max(80)).max(10),
  cta:z.string().max(300), sourceArtifactId:z.string().uuid(),people:peopleSchema.optional(),
}).superRefine((value,ctx)=>{
  const caption=publishCaption(value);
  if(value.platform==="threads"&&caption.length>500)ctx.addIssue({code:"custom",path:["caption"],message:"Threads caption and hashtags together must fit 500 characters."});
  if(value.platform==="instagram"&&caption.length>2200)ctx.addIssue({code:"custom",path:["caption"],message:"Instagram caption, mentions and hashtags must fit 2,200 characters."});
  if(value.people?.tags.length&&value.platform!=="instagram")ctx.addIssue({code:"custom",path:["people","tags"],message:"Person tags are currently supported only for Instagram. Use a caption mention or finish in the platform app."});
  if(value.people?.collaborators.length)ctx.addIssue({code:"custom",path:["people","collaborators"],message:"Collaboration invitations must be completed in the platform app; they are not ordinary tags."});
});
export const publishPackagesSchema=z.array(publishPackageSchema).length(6).refine(items=>new Set(items.map(item=>item.platform)).size===6,"Include each platform once.");
type Artifact={id:string;kind:string;revision?:number;approved:boolean;payload:unknown};
export type PublishPlan=Pick<MasterPlan,"selectedTitle"|"packages"|"timing">;

/** Direct uploads have their own explicit source; never masquerade as an approved script. */
export function publishingSource(found:Artifact[]) {
  const latest=(kind:string)=>found.filter(item=>item.kind===kind).sort((a,b)=>(b.revision??0)-(a.revision??0))[0];
  return latest("direct_upload_brief")??latest("master_plan")??latest("creator_plan");
}

export function publishingBundle(found:Artifact[]) {
  const source=publishingSource(found);
  if(!source?.approved)return null;
  const direct=["direct_upload_brief","creator_plan"].includes(source.kind)?directBriefSchema.safeParse(source.payload):null;
  const master=source.kind==="master_plan"?masterPlanSchema.safeParse(source.payload):null;
  if(!direct?.success&&!master?.success)return null;
  const video=found.filter(item=>item.kind==="final_video"&&mediaMatchesPlan(item,source)).sort((a,b)=>(b.revision??0)-(a.revision??0))[0];
  const media=resolveVideoRenditions(found,source.id,video);
  const copy=found.filter(item=>item.kind==="publish_copy").sort((a,b)=>(b.revision??0)-(a.revision??0))[0];
  const parsed=z.object({sourceArtifactId:z.string(),videoArtifactId:z.string(),packages:publishPackagesSchema,releaseReviewRequired:z.boolean().optional()}).safeParse(copy?.payload);
  const validCopy=copy?.approved&&parsed.success&&parsed.data.sourceArtifactId===source.id&&parsed.data.videoArtifactId===video?.id&&parsed.data.packages.every(item=>item.sourceArtifactId===source.id);
  const starter:PlatformPackage[]=direct?.success?CONTENT_PLATFORMS.map(platform=>({platform,title:direct.data.title,hook:"",caption:direct.data.description.slice(0,platform==="threads"?400:1800),description:direct.data.description.slice(0,4500),keywords:[],hashtags:[],cta:"",sourceArtifactId:source.id})):[];
  return {source,video,...media,copyId:copy?.id??null,direct:direct?.success?direct.data:null,master:master?.success?master.data:null,
    reviewed:Boolean(validCopy||master?.success),releaseReviewRequired:Boolean(found.some(item=>item.kind==="video_rendition"&&item.approved)||(validCopy&&parsed.data.releaseReviewRequired)||master?.success&&master.data.audienceStrategy),
    plan:{selectedTitle:direct?.success?direct.data.title:master!.data!.selectedTitle,packages:validCopy?parsed.data.packages:master?.success?master.data.packages:starter,timing:master?.success?master.data.timing:undefined} satisfies PublishPlan};
}
