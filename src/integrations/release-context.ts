import "server-only";
import {createHash} from "node:crypto";
import type {publishingBundle} from "@/domain/publishing-source";

export function releaseFingerprint(bundle:NonNullable<ReturnType<typeof publishingBundle>>){
  // Package field order is normalized so DB JSONB key ordering is irrelevant.
  const stable=(value:unknown):unknown=>Array.isArray(value)?value.map(stable):value&&typeof value==="object"?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>[key,stable(item)])):value;
  return createHash("sha256").update(JSON.stringify(stable({sourceId:bundle.source.id,videoId:bundle.video?.id,copyId:bundle.copyId,packages:bundle.plan.packages,
    ...(bundle.hasRenditionSelections?{renditionRevision:bundle.renditionRevision,media:bundle.videos.map(item=>({platform:item.platform,videoId:item.video?.id}))}:{})}))).digest("hex");
}

export function hasReleaseApproval(bundle:NonNullable<ReturnType<typeof publishingBundle>>,found:Array<{id:string;kind:string;revision:number;approved:boolean;payload:unknown}>,platform?:string){
  const latest=found.filter(row=>row.kind==="release_approval").sort((a,b)=>b.revision-a.revision)[0];
  // Older approved plans remain readable/sendable until an explicit release
  // exists. Once reviewed, its destination selection is authoritative too.
  if(!latest)return !bundle.releaseReviewRequired;
  const payload=latest?.payload as Record<string,unknown>|undefined;
  const destinations=payload?.destinations;
  return Boolean(latest.approved&&payload?.fingerprint===releaseFingerprint(bundle)&&
    (!platform||Array.isArray(destinations)&&destinations.some(item=>item&&typeof item==="object"&&"platform" in item&&item.platform===platform)));
}
