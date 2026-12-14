import {expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock("@/app/actions/insights",()=>({syncAnalyticsAction:vi.fn()}));
import {LearnWorkspace} from "@/components/LearnWorkspace";
const snapshot=(platform:string,metrics:{views?:number;likes?:number})=>({id:platform,platform,metrics,sourceStatus:`verified:${platform}`,capturedAt:new Date('2026-10-20T06:00:00Z')});
it("labels partial metric coverage instead of implying missing views are zero",()=>{
 const html=renderToStaticMarkup(createElement(LearnWorkspace,{projectId:"project",projectTitle:"Intro",hasPublished:true,snapshots:[snapshot("youtube",{views:0,likes:0}),snapshot("instagram",{likes:0})]}));
 expect(html).toContain("Reported views");
 expect(html).toContain("1 of 2 platforms reporting");
 expect(html).toContain("2 of 2 platforms reporting");
 expect(html).toContain("an unavailable metric is not zero");
 expect(html).not.toContain("Total Views");
});
it("does not invent a view summary when no platform returned views",()=>{
 const html=renderToStaticMarkup(createElement(LearnWorkspace,{projectId:"project",projectTitle:"Intro",hasPublished:true,snapshots:[snapshot("instagram",{likes:0})]}));
 expect(html).not.toContain("Reported views");
 expect(html).toContain("Reported likes");
});
it("routes native-mode learning to this exact project's supported assistant without an API generation button",()=>{
 const html=renderToStaticMarkup(createElement(LearnWorkspace,{projectId:"selected-project",projectTitle:"Intro",hasPublished:true,snapshots:[],nativeMode:true}));
 expect(html).toContain("Sync analytics");expect(html).toContain("Explain these results");
 expect(html).toContain("/settings/assistant?task=learn&amp;project=selected-project");
 expect(html).not.toContain("Refresh + AI experiment");expect(html).not.toContain("Refresh + AI experiment");
});
it("shows setup only for the latest disabled YouTube snapshot, not a stale prior failure",()=>{
 const setup={projectNumberHint:"123456789012",apiUrl:"https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com?project=123456789012"};
 const failed={...snapshot("youtube",{views:5}),sourceStatus:"verified:youtube;advanced:service_disabled"};
 const render=(snapshots:typeof failed[])=>renderToStaticMarkup(createElement(LearnWorkspace,{projectId:"project",projectTitle:"Intro",hasPublished:true,snapshots,analyticsSetup:setup}));
 expect(render([failed])).toContain("Original YouTube analytics project setup");
 expect(render([failed,{...failed,id:"newer",capturedAt:new Date("2026-10-21T06:00:00Z"),sourceStatus:"verified:youtube;advanced:verified"}])).not.toContain("Original YouTube analytics project setup");
});
