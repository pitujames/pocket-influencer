import {expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock("@/app/actions/reply-tests",()=>({queueReplyDeliveryTestAction:vi.fn()}));
vi.mock("@/app/actions/video-replies",()=>({saveVideoReplyContextAction:vi.fn()}));
import {ReplyDeliveryTests} from "@/components/ReplyDeliveryTests";
import {VideoReplyFacts} from "@/components/VideoReplyFacts";
it("requires explicit consent for a one-time public test and shows verification separately",()=>{
 const html=renderToStaticMarkup(createElement(ReplyDeliveryTests,{projectId:"project",enabled:true,schedulerReady:true,tests:[{platform:"facebook",status:"not_run"},{platform:"threads",status:"verifying"}]}));
 expect(html).toContain("one public labelled test comment");expect(html).toContain("disabled");expect(html).toContain("not AI judgement");expect(html).toContain("verifying");
});
it("does not imply a real venue exists for an intro with no approved facts",()=>{
 const html=renderToStaticMarkup(createElement(VideoReplyFacts,{projectId:"project",context:null}));
 expect(html).toContain("Leave this empty for an intro");expect(html).toContain("DNA location");expect(html).not.toContain("Approved reply:");
});
