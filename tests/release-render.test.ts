import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock("@/app/actions/release",()=>({approveReleaseAction:vi.fn(),markManualStoryAction:vi.fn(),setRequestedLinksAction:vi.fn()}));
import {ReleaseReview} from "@/components/ReleaseReview";
import {AudienceStrategy} from "@/components/AudienceStrategy";
import {testPlan} from "./fixtures/crew-plan";
import {projectProgress} from "@/domain/workflow";
it("discloses manual link stickers, unavailable automation and explicit DM opt-in",()=>{
 const html=renderToStaticMarkup(createElement(ReleaseReview,{projectId:"test",sourceId:"source",videoId:"video",copyId:null,title:"A truthful episode",packages:testPlan.packages,release:{id:null,brand:"Test",messagingActive:false,ready:false,destinations:[],deliveries:[],messagingReady:false,storyPublishingEnabled:false},reviewed:true,schedulerReady:false}));
 expect(html).toContain("No follower broadcasts");expect(html).toContain("not a clickable link");expect(html).toContain("app-owner setup");expect(html).toContain('preload="none"');expect(html).not.toContain("Automatically after the public post");
});
it("keeps older plans readable without fabricating strategic reasons",()=>{
 const html=renderToStaticMarkup(createElement(AudienceStrategy,{plan:testPlan,checklist:true}));expect(html).toContain("older plan");expect(html).toContain("has not watched or verified");
});
it("does not mark skipped planning as completed work in direct-upload progress",()=>{
 expect(projectProgress("edit",true)).toBe(0);expect(projectProgress("learn",true)).toBe(100);expect(projectProgress("publish")).toBe(67);
});
it("keeps field labels accessible and approval clearly separate from posting",()=>{
 const html=renderToStaticMarkup(createElement(ReleaseReview,{projectId:"test",sourceId:"source",videoId:"video",copyId:null,title:"A truthful episode",packages:testPlan.packages,release:{id:null,brand:"Test",messagingActive:false,ready:false,destinations:[{platform:"instagram",story:{mode:"manual",headline:"A truthful episode",message:"The video is live",brand:"Test",linkSticker:true},requestedLinks:false}],deliveries:[],messagingReady:false,storyPublishingEnabled:false},reviewed:true,schedulerReady:false}));
 expect(html).toContain('aria-label="Story headline"');expect(html).toContain('aria-label="Announcement message"');
 expect(html).toContain("Asset preview");expect(html).toContain("Nothing posts yet");expect(html).toContain("Preview only");expect(html).not.toContain("Publish publicly now");
});
it("keeps disconnected destinations off without promising an automatic Story",()=>{
 const html=renderToStaticMarkup(createElement(ReleaseReview,{projectId:"test",sourceId:"source",videoId:"video",copyId:null,title:"A truthful episode",packages:testPlan.packages,connections:[],release:{id:null,brand:"Test",messagingActive:false,ready:false,destinations:[],deliveries:[],messagingReady:false,storyPublishingEnabled:false},reviewed:true,schedulerReady:false}));
 expect(html).toContain("Just the video");expect(html).not.toContain('aria-label="Story headline"');expect(html).not.toContain("Download this Story preview");expect(html).toContain("0");
});

it("keeps Stories optional and off for a new release until the creator chooses one",()=>{const html=renderToStaticMarkup(createElement(ReleaseReview,{projectId:"test",sourceId:"source",videoId:"video",copyId:null,title:"An actual video",packages:testPlan.packages,connections:[{platform:"instagram",status:"connected"}],release:{id:null,brand:"Test",messagingActive:false,ready:false,destinations:[],deliveries:[],messagingReady:false,storyPublishingEnabled:false},reviewed:true,schedulerReady:false}));expect(html).toContain("Add an announcement Story (optional)");expect(html).not.toContain('aria-label="Story headline"');expect(html).toContain("Just the video");});
