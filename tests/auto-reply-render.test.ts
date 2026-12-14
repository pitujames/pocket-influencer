import {expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock("@/app/actions/automation",()=>({setAutoRepliesAction:vi.fn()}));
import {AutoReplyControl} from "@/components/AutoReplyControl";
it("shows all four platform checks without confusing enabled with delivery",()=>{
 const html=renderToStaticMarkup(createElement(AutoReplyControl,{projectId:"project",enabled:true,schedulerReady:true,confirmedReplies:1,deliveryCounts:{youtube:1},checks:{instagram:{message:"API returned no comment details",checkedAt:"2026-10-20T08:00:00Z",confirmed:0}}}));
 expect(html).toContain("1 provider-confirmed reply");expect(html).toContain("YouTube · 1 confirmed");expect(html).toContain("Instagram · 0 confirmed");expect(html).toContain("Facebook");expect(html).toContain("Threads");expect(html).toContain("API returned no comment details");expect(html).toContain("Enabled is not a delivery result");
 expect(html).toContain("2026-10-20 08:00 UTC");
});
it("keeps hidden reply-check markup identical across server and browser timezones",()=>{
 const previous=process.env.TZ;
 try{
  process.env.TZ="UTC";const first=renderToStaticMarkup(createElement(AutoReplyControl,{projectId:"project",enabled:false,schedulerReady:false,checks:{instagram:{message:"Checked",checkedAt:"2026-10-23T23:30:00Z"}}}));
  process.env.TZ="Asia/Kolkata";const second=renderToStaticMarkup(createElement(AutoReplyControl,{projectId:"project",enabled:false,schedulerReady:false,checks:{instagram:{message:"Checked",checkedAt:"2026-10-23T23:30:00Z"}}}));
  expect(second).toBe(first);expect(second).toContain("2026-10-23 23:30 UTC");
 }finally{if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous;}
});
it("defaults automatic requests to a no-model policy with a separate optional API consent",()=>{
 const html=renderToStaticMarkup(createElement(AutoReplyControl,{projectId:"project",enabled:false,schedulerReady:true}));
 expect(html).toContain("LOC");expect(html).toContain("no AI request");expect(html).toContain("API-powered appreciation");expect(html).toContain("Provider charges/quota apply");expect(html).not.toContain('type="checkbox" checked');
});
