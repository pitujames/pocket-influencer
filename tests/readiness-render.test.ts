import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("@/app/actions/readiness",()=>({checkInstagramReleaseSetupAction:vi.fn()}));
import {ReleasePreflight} from "@/components/ReleasePreflight";
it("distinguishes setup evidence from delivery and discloses the bounded read check",()=>{
 const html=renderToStaticMarkup(createElement(ReleasePreflight,{saved:{checkedAt:"2026-10-24T12:00:00Z",identityMatches:true,businessAccount:false,publishingPermission:true,messagingPermission:true,messagesSubscription:"not_found"}}));
 expect(html).toContain("At most two read requests");expect(html).toContain("not a delivery receipt");expect(html).toContain("use manual Story handoff");expect(html).toContain("owner must review Meta webhook setup");
});
