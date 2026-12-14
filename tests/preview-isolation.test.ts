import {afterEach,expect,it,vi} from "vitest";
import {proxy,config} from "@/proxy";
import {NextRequest} from "next/server";
afterEach(()=>vi.unstubAllEnvs());
it("returns an actual 404 in production even if the local preview flag is set",()=>{
 vi.stubEnv("NODE_ENV","production");vi.stubEnv("CREATOR_LOCAL_PREVIEW","1");vi.stubEnv("VERCEL",undefined);
 const response=proxy();expect(response.status).toBe(404);expect(response.headers.get("Cache-Control")).toBe("no-store");
});
it("does not enable a development preview without explicit local opt-in",()=>{
 vi.stubEnv("NODE_ENV","development");vi.stubEnv("CREATOR_LOCAL_PREVIEW",undefined);vi.stubEnv("VERCEL",undefined);
 expect(proxy().status).toBe(404);
});
it("preserves opted-in local visual testing",()=>{
 vi.stubEnv("NODE_ENV","development");vi.stubEnv("CREATOR_LOCAL_PREVIEW","1");vi.stubEnv("VERCEL",undefined);
 expect(proxy().headers.get("x-middleware-next")).toBe("1");
 expect(config.matcher).toEqual(["/dev-preview/:path*","/workspace/:path*"]);
});
it("never enables the local fixture on Vercel",()=>{
 vi.stubEnv("NODE_ENV","development");vi.stubEnv("CREATOR_LOCAL_PREVIEW","1");vi.stubEnv("VERCEL","1");
 expect(proxy().status).toBe(404);
});
it("allows only real workspace sections through to normal page authentication",()=>{
 vi.stubEnv("NODE_ENV","production");
 for(const section of ["connections","ideas","planning","publishing","growth"])expect(proxy(new NextRequest(`https://example.test/workspace/${section}`)).headers.get("x-middleware-next")).toBe("1");
});
it("returns a real 404 for unknown or nested workspace paths before headers stream",()=>{
 vi.stubEnv("NODE_ENV","production");
 for(const path of ["/workspace/not-a-section","/workspace/connections/extra"])expect(proxy(new NextRequest(`https://example.test${path}`)).status).toBe(404);
});
