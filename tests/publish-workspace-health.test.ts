import {beforeEach,expect,it,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
const state=vi.hoisted(()=>({workspace:vi.fn(),policy:vi.fn(),release:vi.fn(),comments:vi.fn(),posting:vi.fn(),desk:vi.fn((_props:Record<string,unknown>)=>null),replies:vi.fn((_props:Record<string,unknown>)=>null),user:{id:"owner"} as {id:string}|null}));
vi.mock("@/data/publish",()=>({loadPublishWorkspace:state.workspace}));
vi.mock("@/data/auto-replies",()=>({loadAutoReplyPolicy:state.policy}));
vi.mock("@/data/release",()=>({loadRelease:state.release}));
vi.mock("@/automation/status",()=>({replySchedulerAvailable:state.comments}));
vi.mock("@/automation/schedule-access",()=>({scheduleAccessStatus:state.posting}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("@/components/PublishingDesk",()=>({PublishingDesk:state.desk}));
vi.mock("@/components/AutoReplyControl",()=>({AutoReplyControl:state.replies}));
vi.mock("@/components/VideoWorkspaceNav",()=>({VideoWorkspaceNav:()=>null}));
vi.mock("@/components/ReviewedTeamBrief",()=>({ReviewedTeamBrief:()=>null}));
vi.mock("@/components/PostShareKit",()=>({PostShareKit:()=>null}));
vi.mock("@/components/ScheduledReleaseStatus",()=>({ScheduledReleaseStatus:()=>null}));
import Publish from "@/app/publish/page";
beforeEach(()=>{vi.clearAllMocks();state.user={id:"owner"};state.workspace.mockResolvedValue({project:{id:"resolved-project",channelId:"resolved-channel",title:"Owned"},publications:[{status:"published"}],schedules:[]});state.policy.mockResolvedValue({enabled:true});state.release.mockResolvedValue(null);state.comments.mockResolvedValue(true);state.posting.mockResolvedValue({ready:false});});
it("uses the resolved owned video for release/policy health even when no project was supplied in the URL",async()=>{
  renderToStaticMarkup(await Publish({searchParams:Promise.resolve({})}));
  expect(state.comments).toHaveBeenCalledExactlyOnceWith("resolved-project");expect(state.policy).toHaveBeenCalledExactlyOnceWith("resolved-project");expect(state.release).toHaveBeenCalledExactlyOnceWith("resolved-project");expect(state.posting).toHaveBeenCalledExactlyOnceWith("resolved-channel");
  expect(state.desk.mock.calls[0][0]).toMatchObject({projectId:"resolved-project",schedulerReady:false});expect(state.replies.mock.calls[0][0]).toMatchObject({projectId:"resolved-project",schedulerReady:true});
});
it("an unavailable or foreign project cannot inherit another channel's ready worker or policy",async()=>{
  state.workspace.mockResolvedValue(null);renderToStaticMarkup(await Publish({searchParams:Promise.resolve({project:"foreign-or-unavailable"})}));
  expect(state.comments).not.toHaveBeenCalled();expect(state.posting).not.toHaveBeenCalled();expect(state.policy).not.toHaveBeenCalled();expect(state.release).not.toHaveBeenCalled();expect(state.desk.mock.calls[0][0]).toMatchObject({schedulerReady:false,releaseReady:false});expect(state.replies).not.toHaveBeenCalled();
});
it("signed-out rendering never reads channel workers or saved release permissions",async()=>{
  state.user=null;renderToStaticMarkup(await Publish({searchParams:Promise.resolve({})}));expect(state.comments).not.toHaveBeenCalled();expect(state.posting).not.toHaveBeenCalled();expect(state.policy).not.toHaveBeenCalled();expect(state.release).not.toHaveBeenCalled();expect(state.desk).not.toHaveBeenCalled();
});
