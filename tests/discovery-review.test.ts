import {describe,expect,it,vi} from "vitest";
import type {DNAResearch,ResearchVideo} from "@/domain/channel-intelligence";
import {researchVideoRows,sourceReviewFields,researchComparisons} from "@/domain/discovery-review";
import {hasReleaseApproval,releaseFingerprint} from "@/integrations/release-context";
import {publishingBundle} from "@/domain/publishing-source";
import {testPlan} from "./fixtures/crew-plan";
import {initialReleasePlatforms} from "@/domain/release";
vi.mock("server-only",()=>({}));
const source="00000000-0000-4000-8000-000000000001",videoId="00000000-0000-4000-8000-000000000002",creatorId=`UC${"a".repeat(22)}`;
const video:ResearchVideo={id:"AAAAAAAAAAA",title:"Real metadata title",creatorId,creator:"Example channel",publishedAt:"2026-10-20T22:00:00Z",capturedAt:"2026-10-28T06:00:00Z",views:1000,followers:100,durationSeconds:50,query:"food Thane"};
const baseline=["BBBBBBBBBBB","CCCCCCCCCCC","DDDDDDDDDDD"].map(id=>({...video,id,views:100}));
const research:DNAResearch={channelId:source,dnaUpdatedAt:video.capturedAt,capturedAt:video.capturedAt,queries:[video.query],videos:[{...video,id:"EEEEEEEEEEE",creatorId:`UC${"b".repeat(22)}`,views:99999},video],comparisons:baseline,warnings:[]};
describe("useful DNA reference handoff",()=>{
 it("ranks a real comparison before unsupported popular videos, including later results",()=>{const rows=researchVideoRows(research,{mode:"outlier",platform:"all",query:""});expect(rows[0].id).toBe(video.id);});
 it("applies the same platform, text and creator filters to displayed references and counts",()=>{expect(researchVideoRows(research,{mode:"recent",platform:"instagram",query:""})).toEqual([]);expect(researchVideoRows(research,{mode:"recent",platform:"youtube",query:"  Thane  "})).toHaveLength(2);expect(researchVideoRows(research,{mode:"outlier",platform:"all",query:"",size:"big"})).toEqual([]);});
 it("prefills observed metadata without inventing video review, format, adaptation or a fresh capture",()=>{const values=sourceReviewFields({...video,views:0,followers:null});expect(values).toMatchObject({url:"https://www.youtube.com/watch?v=AAAAAAAAAAA",creator:creatorId,published:"2026-10-21",views:"0",followers:""});for(const key of ["observed","adaptation","format","capturedAt"])expect(values).not.toHaveProperty(key);});
 it("reuses already fetched metadata as unique baseline candidates without another API request",()=>{expect(researchComparisons({...research,comparisons:[...baseline,video]}).filter(item=>item.id===video.id)).toHaveLength(1);});
});
describe("approval covers the selected release destinations",()=>{
 it("starts with connected publishing destinations while preserving explicit earlier selections",()=>{const platforms=["youtube","instagram","facebook","threads","pinterest","snapchat"];expect(initialReleasePlatforms(platforms,null,[{platform:"youtube",status:"connected"},{platform:"instagram",status:"needs_attention"}])).toEqual(["youtube"]);expect(initialReleasePlatforms(platforms,["pinterest"],[])).toEqual(["pinterest"]);expect(initialReleasePlatforms(platforms,null,[])).toEqual([]);});
 const found=[{id:source,kind:"master_plan",revision:1,approved:true,payload:{...testPlan,packages:testPlan.packages.map(item=>({...item,sourceArtifactId:source}))}},{id:videoId,kind:"final_video",revision:1,approved:true,payload:{sourceArtifactId:source,pathname:`final/${source}/master.mp4`}}];
 const bundle=publishingBundle(found)!;
 const release={id:"release",kind:"release_approval",revision:1,approved:true,payload:{fingerprint:releaseFingerprint(bundle),destinations:[{platform:"instagram"}]}};
 it("keeps legacy plan approval but enforces an explicitly reviewed platform list",()=>{expect(hasReleaseApproval(bundle,found,"youtube")).toBe(true);expect(hasReleaseApproval(bundle,[...found,release],"instagram")).toBe(true);expect(hasReleaseApproval(bundle,[...found,release],"youtube")).toBe(false);});
 it("requires renewed approval after a reviewed release is revoked or changed",()=>{expect(hasReleaseApproval(bundle,[...found,{...release,approved:false}],"instagram")).toBe(false);expect(hasReleaseApproval(bundle,[...found,{...release,payload:{...release.payload,fingerprint:"different"}}],"instagram")).toBe(false);});
});
