import {z} from "zod";
import {CREATOR_PLATFORMS} from "./creator-options";
import {discoveryPlatform,discoveryVideoUrl} from "./niche-discovery";
import {originalPostLinks} from "./creative-directions";
export const connectedResearchSchema=z.object({channelId:z.string().uuid(),dnaUpdatedAt:z.string().datetime(),checkedAt:z.string().datetime(),references:z.array(z.object({url:z.string().url(),title:z.string().max(300),platform:z.enum(CREATOR_PLATFORMS),scope:z.enum(["public_reference","own_account_history"]),capturedAt:z.string().datetime(),excerpt:z.string().max(600)})).max(36),coverage:z.array(z.object({platform:z.enum(CREATOR_PLATFORMS),status:z.enum(["public_reference","own_account_history","unavailable","no_results","failed"]),reason:z.string().max(350)})).max(6)});
export type ConnectedResearch=z.infer<typeof connectedResearchSchema>;
/** PostgreSQL JSONB rejects NUL and unpaired UTF-16 surrogates. A provider's
 * earlier substring cut can leave half an emoji; keep bounded text well formed. */
export function safeResearchText(text:string,limit:number){return text.toWellFormed().replace(/\u0000/g,"").slice(0,limit).toWellFormed();}
/** Count actual cited/saved links only; never infer coverage from login badges. */
export function researchCoverage(references:unknown[],answer="",platforms:readonly string[]=CREATOR_PLATFORMS){
 const text=JSON.stringify(references),saved=originalPostLinks(text,Infinity),returned=originalPostLinks(answer,Infinity);
 const records=references.flatMap(value=>{const parsed=connectedResearchSchema.safeParse(value);return parsed.success?[parsed.data]:[];});
 const ownUrls=new Set(records.flatMap(row=>row.references.filter(ref=>ref.scope==="own_account_history").flatMap(ref=>{const url=validReferenceUrl(ref.url,ref.platform);return url?[url]:[];})));
 return platforms.map(platform=>{const links=saved.filter(row=>row.platform===platform),supplied=returned.filter(row=>row.platform===platform),status=records.flatMap(row=>row.coverage).find(row=>row.platform===platform);
  const publicLinks=links.filter(link=>!ownUrls.has(link.url)),hasPublic=publicLinks.length>0||supplied.length>0;
  return {platform,saved:links.length,returned:supplied.length,status:hasPublic?"public_reference":links.length?"own_account_history":status?.status??"unavailable",reason:hasPublic?"Saved or supplied public links; freshness, actual format and outlier evidence still need review. Own-account posts remain separate below.":status?.reason??"No saved source for this platform. Use supported research in your own assistant or add a direct reference; no all-platform search is claimed."};
 });
}
export function validReferenceUrl(value:string,platform:string){const normalized=discoveryVideoUrl(value);return normalized&&discoveryPlatform(normalized)===platform?normalized:null;}
