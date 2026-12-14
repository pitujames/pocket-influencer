import {it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {releaseFingerprint,hasReleaseApproval} from "@/integrations/release-context";
import {publishingBundle} from "@/domain/publishing-source";
import {CONTENT_PLATFORMS} from "@/domain/platforms";
const source="5ab527ab-bdda-45c2-bdd5-90be45ccffcc",video="6ab527ab-bdda-45c2-bdd5-90be45ccffcc";
function fixture(){return [{id:source,kind:"direct_upload_brief",revision:1,approved:true,payload:{title:"Test episode",description:"This is a factual test episode description",language:"English"}},{id:video,kind:"final_video",revision:1,approved:true,payload:{sourceArtifactId:source,pathname:"final/test/video.mp4"}},{id:"7ab527ab-bdda-45c2-bdd5-90be45ccffcc",kind:"publish_copy",revision:1,approved:true,payload:{sourceArtifactId:source,videoArtifactId:video,releaseReviewRequired:true,packages:CONTENT_PLATFORMS.map(platform=>({platform,title:"Test episode",hook:"Actual hook",caption:"A factual episode caption",keywords:[],hashtags:[],cta:"Watch",sourceArtifactId:source}))}}];}
it("requires renewed approval after material copy changes but preserves legacy reads",()=>{
 const found=fixture(),bundle=publishingBundle(found)!;expect(bundle).toBeTruthy();expect(hasReleaseApproval(bundle,found)).toBe(false);
 const release={id:"release",kind:"release_approval",revision:1,approved:true,payload:{fingerprint:releaseFingerprint(bundle)}};
 expect(hasReleaseApproval(bundle,[...found,release])).toBe(true);
 const changed={...bundle,plan:{...bundle.plan,packages:bundle.plan.packages.map(item=>({...item,caption:"Changed caption"}))}};
 expect(hasReleaseApproval(changed,[...found,release])).toBe(false);
 expect(hasReleaseApproval({...bundle,releaseReviewRequired:false},[])).toBe(true);
});
