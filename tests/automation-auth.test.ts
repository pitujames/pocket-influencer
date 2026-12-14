import {afterEach,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
const mocks=vi.hoisted(()=>({insert:vi.fn(),after:vi.fn()}));
vi.mock("@/db/client",()=>({databaseConfigured:true,db:{insert:mocks.insert}}));
vi.mock("@/automation/runner",()=>({runCreatorAutomation:vi.fn()}));
vi.mock("next/server",async()=>{const actual=await vi.importActual<typeof import("next/server")>("next/server");return {...actual,after:mocks.after};});
import {GET} from "@/app/api/automation/tick/route";
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
it("rejects missing and wrong secrets without DB work",async()=>{
 vi.stubEnv("CREATOR_AUTOMATION_SECRET","x".repeat(40));
 for(const auth of [undefined,"Bearer wrong","Bearer "+"y".repeat(40)]){const result=await GET(new Request("https://example.test/api/automation/tick",{headers:auth?{authorization:auth}:{}}));expect(result.status).toBe(401);}
 expect(mocks.insert).not.toHaveBeenCalled();expect(mocks.after).not.toHaveBeenCalled();
});
it("rejects even matching secrets that are too short",async()=>{vi.stubEnv("CREATOR_AUTOMATION_SECRET","short");expect((await GET(new Request("https://example.test",{headers:{authorization:"Bearer short"}}))).status).toBe(401);});
it("honors the emergency restore pause before database work or background dispatch",async()=>{
 vi.stubEnv("CREATOR_AUTOMATION_SECRET","x".repeat(40));vi.stubEnv("CREATOR_AUTOMATION_PAUSED","true");
 const result=await GET(new Request("https://example.test/api/automation/tick",{headers:{authorization:`Bearer ${"x".repeat(40)}`}}));
 expect(result.status).toBe(503);expect(result.headers.get("cache-control")).toBe("no-store");expect(mocks.insert).not.toHaveBeenCalled();expect(mocks.after).not.toHaveBeenCalled();
});
