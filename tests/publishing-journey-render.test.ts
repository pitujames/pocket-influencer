import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock("@/app/actions/direct-publish",()=>({generatePublishCopyAction:vi.fn(),savePublishCopyAction:vi.fn()}));
vi.mock("@/app/actions/publish-recovery",()=>({allowPublishRetryAction:vi.fn()}));
vi.mock("@/app/actions/automation",()=>({schedulePublicationAction:vi.fn(),cancelScheduledPublicationAction:vi.fn()}));
vi.mock("@/app/actions/cloud-schedule",()=>({saveCloudScheduleAction:vi.fn()}));
vi.mock("@/app/actions/release",()=>({approveReleaseAction:vi.fn(),markManualStoryAction:vi.fn(),setRequestedLinksAction:vi.fn()}));
vi.mock("@/app/actions/insights",()=>({checkYouTubeVisibilityAction:vi.fn()}));
vi.mock("@/app/actions/facebook-visibility",()=>({checkFacebookVisibilityAction:vi.fn()}));
import {PublishingJourney} from "@/components/PublishingJourney";
import {PublishStudio} from "@/components/PublishStudio";
import {PublishPlatformButton} from "@/components/PublishPlatformButton";
import {ReleaseDeliveryHistory} from "@/components/ReleaseDeliveryHistory";
import {testPlan} from "./fixtures/crew-plan";
const props={projectId:"project",sourceId:"source",videoId:"video",copyId:null,reviewed:false,packages:testPlan.packages,connections:[{platform:"instagram",status:"connected"}],posts:[],schedulerReady:false};
it("starts with copy, not a Story form or an enabled public-send action",()=>{
 const html=renderToStaticMarkup(createElement(PublishingJourney,{...props,title:"My episode",release:null}));
 expect(html).toContain("Make every caption yours");expect(html).not.toContain("Give your episode an introduction");expect(html).not.toContain("Publish publicly now");
 expect(html).toMatch(/disabled=""[^>]*>.*?2<\/span>/);
 expect(html).toContain('aria-current="step"');
});
it("does not offer API generation in Pro mode and leaves copy review explicit",()=>{
 const html=renderToStaticMarkup(createElement(PublishStudio,{...props,nativeMode:true}));
 expect(html).not.toContain("Generate titles &amp; captions");expect(html).toContain("Titles &amp; SEO with Companion");expect(html).toContain("/settings/assistant?task=publish&amp;project=project");expect(html).toContain("does not approve or publish this release");expect(html).toContain("Save &amp; approve copy");
});
it("offers explicit profile insertion in drafts, never silently changes delivered copy",()=>{
 const officialLinks={version:1 as const,confirmed:true as const,links:[{platform:"x" as const,url:"https://x.com/example"}]};
 const draft=renderToStaticMarkup(createElement(PublishStudio,{...props,officialLinks}));expect(draft).toContain("Add profiles to these drafts");expect(draft).toContain("Nothing is added to existing posts");
 const delivery=renderToStaticMarkup(createElement(PublishStudio,{...props,officialLinks,view:"delivery"}));expect(delivery).not.toContain("https://x.com/example");expect(delivery).not.toContain("Add profiles to these drafts");
});
it("offers export destinations without displaying six editing forms at once",()=>{
 const html=renderToStaticMarkup(createElement(PublishStudio,props));
 expect(html).toContain("Other destinations &amp; exports");
 expect((html.match(/ hidden=""/g)??[]).length).toBe(5);
 expect(html).not.toContain("Publish publicly now");
});
it("clearly labels the default YouTube delivery as private",()=>{
 const html=renderToStaticMarkup(createElement(PublishPlatformButton,{projectId:"project",platform:"youtube",published:false}));
 expect(html).toContain("Upload privately");expect(html).not.toContain("Publish now");expect(html).toContain("Private upload");
});
it.each(["youtube","facebook"])("does not offer a false local cancellation for a provider-held %s schedule",platform=>{
 const html=renderToStaticMarkup(createElement(PublishPlatformButton,{projectId:"project",platform,published:false,publicationStatus:"scheduled",scheduledFor:"2030-01-01T14:30:00Z",publishedUrl:"https://example.test/saved-upload",schedulerReady:false}));
 expect(html).toContain("holds this schedule");expect(html).toContain("Public release is not yet confirmed");expect(html).toContain("does not cancel a platform-held schedule");expect(html).not.toContain("Cancel schedule</button>");expect(html).not.toContain("Published · provider confirmed");expect(html).not.toContain("Publish publicly now");
});
it.each(["uploaded_private","uploaded_unlisted","processing"])("does not call %s a public release or offer another upload",status=>{
 const html=renderToStaticMarkup(createElement(PublishPlatformButton,{projectId:"project",platform:"youtube",published:false,publishedUrl:"https://youtube.com/watch?v=local",publicationStatus:status}));
 expect(html).toContain("Check public status");expect(html).not.toContain("Upload privately");expect(html).not.toContain("Publish publicly now");expect(html).not.toContain("public and processed");
});
it("keeps an accepted Facebook processing upload out of the published state",()=>{
 const html=renderToStaticMarkup(createElement(PublishPlatformButton,{projectId:"project",platform:"facebook",published:false,publishedUrl:"https://facebook.com/synthetic",publicationStatus:"processing"}));expect(html).toContain("Public release is not confirmed");expect(html).toContain("Check public status");expect(html).not.toContain("Published · provider confirmed");expect(html).not.toContain("Publish publicly now");
});
it("does not hide uncertain delivery behind a saved URL success badge",()=>{
 const html=renderToStaticMarkup(createElement(PublishPlatformButton,{projectId:"project",platform:"youtube",published:false,publishedUrl:"https://youtube.com/watch?v=local",publicationStatus:"needs_review"}));
 expect(html).toContain("Confirmation interrupted");expect(html).toContain("Check public status");expect(html).not.toContain("provider confirmed");
});
it("does not present a historical YouTube badge as a fresh visibility check",()=>{
 const html=renderToStaticMarkup(createElement(PublishPlatformButton,{projectId:"project",platform:"youtube",published:true,publishedUrl:"https://youtube.com/watch?v=local",publicationStatus:"published"}));
 expect(html).toContain("Saved public release");expect(html).toContain("Check public status");expect(html).not.toContain("public and processed");
});
it("previews the actual YouTube description rather than a different social caption",()=>{
 const packages=props.packages.map(item=>item.platform==="youtube"?{...item,caption:"SOCIAL_CAPTION_ONLY",description:"REVIEWED_YOUTUBE_DESCRIPTION"}:item);
 const html=renderToStaticMarkup(createElement(PublishStudio,{...props,packages,connections:[{platform:"youtube",status:"connected"}],reviewed:true,releaseReady:true,view:"delivery"}));
 expect(html).toContain("REVIEWED_YOUTUBE_DESCRIPTION");expect(html).not.toContain("SOCIAL_CAPTION_ONLY");expect(html).toContain("Approved title and description");
});
it("keeps manual Story completion and provider confirmation distinct",()=>{
 const html=renderToStaticMarkup(createElement(ReleaseDeliveryHistory,{projectId:"project",deliveries:[{id:"job",platform:"instagram",type:"release_story",status:"manual_action_required",error:null,updatedAt:"2026-10-22T10:00:00Z",output:{episodeUrl:"https://www.instagram.com/reel/example/",assetPathname:"story/project/approved.jpg"}}]}));
 expect(html).toContain("Stories &amp; requested links");expect(html).toContain("Copy confirmed episode link");expect(html).toContain("I finished this in the social app");expect(html).toContain("never republishes your video");
});
