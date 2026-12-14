import {beforeEach,expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
const mocks=vi.hoisted(()=>({loadHome:vi.fn(),redirect:vi.fn((url:string)=>{throw new Error(`redirect:${url}`);})}));
vi.mock("next/navigation",()=>({redirect:mocks.redirect}));
vi.mock("@/data/home",()=>({loadHome:mocks.loadHome}));
vi.mock("@/components/CreatorLanding",()=>({CreatorLanding:()=>createElement("p",null,"Public home")}));
vi.mock("@/components/HomeHub",()=>({HomeHub:()=>createElement("p",null,"Your workspace")}));
vi.mock("@/components/PlatformConnections",()=>({PlatformConnections:({message}:{message?:string})=>createElement("p",null,message)}));
vi.mock("@/components/CreatorSetupPath",()=>({CreatorSetupPath:()=>null}));
vi.mock("@/components/ChannelLinksSettings",()=>({ChannelLinksSettings:()=>null}));
vi.mock("@/data/platforms",()=>({loadPlatformConnections:async()=>[]}));
vi.mock("@/data/foundation",()=>({loadFoundation:async()=>null}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>null}));
vi.mock("@/data/channel-links",()=>({loadChannelLinksWorkspace:async()=>null}));
import Home from "@/app/page";
import Accounts from "@/app/accounts/page";
beforeEach(()=>{vi.clearAllMocks();mocks.loadHome.mockResolvedValue({user:{name:"Creator"},channel:null,connections:0});});

it("does not silently drop an OAuth failure into the normal home screen",async()=>{
  await expect(Home({searchParams:Promise.resolve({error:"state_mismatch"})})).rejects.toThrow("redirect:/accounts?error=connection-session");
  expect(mocks.loadHome).not.toHaveBeenCalled();
});
it("preserves normal home navigation and never reflects unknown query text",async()=>{
  const html=renderToStaticMarkup(await Home({searchParams:Promise.resolve({error:"private-untrusted-query"})}));
  expect(mocks.redirect).not.toHaveBeenCalled();expect(html).toContain("Your workspace");expect(html).not.toContain("private-untrusted-query");
});
it("shows same-browser recovery rather than success when the connection failed",async()=>{
  const html=renderToStaticMarkup(await Accounts({searchParams:Promise.resolve({error:"state_mismatch",connected:"youtube"})}));
  expect(html).toContain("Connection failed");expect(html).toContain("finish in this browser");expect(html).not.toContain("account connected and verified");
});
it("does not expose arbitrary provider query text as an account error",async()=>{
  const html=renderToStaticMarkup(await Accounts({searchParams:Promise.resolve({error:"private-untrusted-query"})}));
  expect(html).toContain("Start a fresh connection");expect(html).not.toContain("private-untrusted-query");
});
