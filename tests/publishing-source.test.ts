import {describe,it,expect} from "vitest";
import {publishingBundle,publishingSource,publishPackagesSchema} from "@/domain/publishing-source";
import {testPlan} from "./fixtures/crew-plan";
const sourceId="11111111-1111-4111-8111-111111111111",videoId="22222222-2222-4222-8222-222222222222";
const brief={id:sourceId,kind:"direct_upload_brief",revision:1,approved:true,payload:{title:"Thane bill battle",description:"We met a subscriber and played a food challenge at their favourite place.",language:"Hinglish"}};
const video={id:videoId,kind:"final_video",revision:1,approved:true,payload:{pathname:"final/test.mp4",sourceArtifactId:sourceId}};
describe("direct publishing handoff",()=>{
 it("accepts a direct brief without inventing a master plan",()=>{const result=publishingBundle([brief,video]);expect(result?.direct?.language).toBe("Hinglish");expect(result?.master).toBe(null);expect(result?.reviewed).toBe(false);expect(result?.plan.packages).toHaveLength(6);expect(result?.video?.id).toBe(videoId);});
 it("requires explicit copy approval bound to this source AND video",()=>{const packages=publishingBundle([brief,video])!.plan.packages;const copy={id:"copy",kind:"publish_copy",revision:1,approved:true,payload:{sourceArtifactId:sourceId,videoArtifactId:videoId,packages}};expect(publishingBundle([brief,video,copy])?.reviewed).toBe(true);expect(publishingBundle([brief,video,{...copy,approved:false}])?.reviewed).toBe(false);expect(publishingBundle([brief,{...video,id:"replacement"},copy])?.reviewed).toBe(false);});
 it("never accepts missing or stale media bindings",()=>{expect(publishingBundle([brief,{...video,payload:{pathname:"test"}}])?.video).toBeUndefined();expect(publishingBundle([{...brief,approved:false},video])).toBe(null);});
 it("keeps the approved team path working",()=>{const master={id:sourceId,kind:"master_plan",revision:1,approved:true,payload:testPlan};expect(publishingBundle([master,video])?.master).toEqual(testPlan);expect(publishingBundle([master,video])?.reviewed).toBe(true);});
 it("selects the highest source revision, not array order",()=>{expect(publishingSource([brief,{...brief,id:"new",revision:2}])?.id).toBe("new");});
 it("requires unique destinations and enforces Threads combined length",()=>{const packages=publishingBundle([brief,video])!.plan.packages;expect(publishPackagesSchema.safeParse(packages).success).toBe(true);expect(publishPackagesSchema.safeParse(packages.map(p=>({...p,platform:"youtube"}))).success).toBe(false);expect(publishPackagesSchema.safeParse(packages.map(p=>p.platform==="threads"?{...p,caption:"x".repeat(499),hashtags:["food"]}:p)).success).toBe(false);});
});
