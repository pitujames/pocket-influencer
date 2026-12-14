import {afterEach,describe,expect,it,vi} from "vitest";
import {createHash} from "node:crypto";
import {crc32} from "node:zlib";
import {copyFile,mkdtemp,mkdir,readFile,writeFile,rm} from "node:fs/promises";
import {dirname,join,resolve,win32,posix} from "node:path";
import {createRequire} from "node:module";
import {buildStarterKit,STARTER_KIT_FILES,STARTER_KIT_VERSION} from "@/assistant/starter-kit";
import nextConfig from "../next.config";

vi.mock("server-only",()=>({}));
const mocks=vi.hoisted(()=>({user:vi.fn(),allowed:vi.fn()}));
vi.mock("@/lib/current-user",()=>({currentUser:mocks.user}));
vi.mock("@/assistant/http",async()=>{const actual=await vi.importActual<typeof import("@/assistant/http")>("@/assistant/http");return {...actual,assistantPilotAllowed:mocks.allowed};});
import {GET} from "@/app/api/assistant/starter-kit/route";

const base=resolve(".qa-temp");const fixtures:string[]=[];
async function fixture(){await mkdir(base,{recursive:true});const root=await mkdtemp(join(base,"starter-kit-test-"));fixtures.push(root);for(const name of STARTER_KIT_FILES){const target=join(root,"assistant-client",name);await mkdir(dirname(target),{recursive:true});await copyFile(join("assistant-client",name),target);}return root;}
afterEach(async()=>{vi.clearAllMocks();for(const root of fixtures.splice(0)){if(!root.startsWith(base+"\\starter-kit-test-")&&!root.startsWith(base+"/starter-kit-test-"))throw new Error("Unsafe test cleanup path");await rm(root,{recursive:true,force:true});}});

function readZip(zip:Buffer){
  const files=new Map<string,Buffer>();let offset=0;
  while(zip.readUInt32LE(offset)===0x04034b50){
    const size=zip.readUInt32LE(offset+18);const nameLength=zip.readUInt16LE(offset+26);const extraLength=zip.readUInt16LE(offset+28);
    const name=zip.subarray(offset+30,offset+30+nameLength).toString("utf8");const start=offset+30+nameLength+extraLength;
    expect(zip.readUInt16LE(offset+8)).toBe(0);const bytes=zip.subarray(start,start+size);expect(zip.readUInt32LE(offset+14)).toBe(crc32(bytes));files.set(name.replace("CreatorCrew-Pro-Starter/",""),bytes);offset=start+size;
  }
  expect(zip.readUInt32LE(offset)).toBe(0x02014b50);expect(zip.readUInt32LE(zip.length-22)).toBe(0x06054b50);expect(zip.readUInt16LE(zip.length-12)).toBe(files.size);
  return files;
}

describe("downloadable Pro starter",()=>{
  it("keeps deployment trace include/exclude rules aligned with the exact package allowlist",()=>{
    const includes=nextConfig.outputFileTracingIncludes!["/api/assistant/starter-kit"];
    expect(includes).toEqual(STARTER_KIT_FILES.map(file=>`./assistant-client/${file}`));
    const picomatch=createRequire(import.meta.url)("next/dist/compiled/picomatch");
    const excludes=nextConfig.outputFileTracingExcludes!["/api/assistant/starter-kit"];
    // Match Next's actual absolute-root join, not only a relative glob. In
    // particular, Windows escaping breaks the formerly used negated extglob.
    for(const paths of [win32,posix]){
      const root=paths===win32?"C:\\creator-workspace":"/creator-workspace";
      const excluded=picomatch(excludes.map(pattern=>paths.join(root,pattern)),{dot:true,contains:true});
      for(const name of STARTER_KIT_FILES)expect(excluded(paths.join(root,"assistant-client",name)),`${paths===win32?"Windows":"POSIX"} ${name}`).toBe(false);
      for(const name of [".private/connection.json","workspace/.agents/mcp_config.json","workspace/GEMINI.md","workspace/.agents/skills/creatorcrew/SKILL.md","native-antigravity-settings.json","README.md","gemini-extension.json","launch-antigravity.mjs","launch-gemini.mjs","policies/local-safety.toml"]){expect(excluded(paths.join(root,"assistant-client",name)),`${paths===win32?"Windows":"POSIX"} ${name}`).toBe(true);}
      // The installed JS matcher escapes Windows wildcard backslashes; exact
      // sensitive paths above cover this workspace, Linux globs cover future
      // descendants, and the real post-build checker rejects any extra file.
      if(paths===posix)for(const name of [".private/arbitrary/nested.env","workspace/arbitrary/nested.json","policies/future-policy.toml"]){expect(excluded(paths.join(root,"assistant-client",name)),name).toBe(true);}
    }
  });
  it("packages exactly the approved generic sources and truthful manifest, deterministically",async()=>{
    const archive=await buildStarterKit();expect(archive.length).toBeLessThan(150_000);expect(archive.equals(await buildStarterKit())).toBe(true);
    const files=readZip(archive);expect([...files.keys()]).toEqual([...STARTER_KIT_FILES,"starter-manifest.json",".private/PUT-CONNECTION-HERE.txt"]);
    const manifest=JSON.parse(files.get("starter-manifest.json")!.toString());expect(manifest.version).toBe(STARTER_KIT_VERSION);expect(manifest.containsPrivateConnection).toBe(false);
    for(const {name,sha256} of manifest.files){expect(files.get(name)).toEqual(await readFile(join("assistant-client",name)));expect(sha256).toBe(createHash("sha256").update(files.get(name)!).digest("hex"));}
    expect(archive.toString()).not.toMatch(/[A-Z]:[\\/]Users[\\/]|tasteanddare@gmail\.com|pitujames007@gmail\.com/);
    expect([...files.keys()].some(name=>/connection\.json$|\.env|\.exe$|native-antigravity-settings|launch-gemini/.test(name))).toBe(false);
  });
  it("ignores private connections, auth caches, environment files and binaries even if present",async()=>{
    const root=await fixture();await mkdir(join(root,"assistant-client",".private"),{recursive:true});
    for(const name of [".private/connection.json",".env","oauth_creds.json","agy.exe"]){await writeFile(join(root,"assistant-client",name),"DO-NOT-DISTRIBUTE-secret");}
    const archive=await buildStarterKit(root);expect(archive.includes(Buffer.from("DO-NOT-DISTRIBUTE-secret"))).toBe(false);expect(readZip(archive).size).toBe(STARTER_KIT_FILES.length+2);
  });
  it("fails closed if an approved asset accidentally includes a real bearer or developer PC path",async()=>{
    const root=await fixture();const target=join(root,"assistant-client","START-HERE.md");
    await writeFile(target,`cc_assistant_00000000-0000-4000-8000-000000000000.${"A".repeat(43)}`);await expect(buildStarterKit(root)).rejects.toThrow("safety");
    await writeFile(target,"C:\\Users\\Someone\\private-file");await expect(buildStarterKit(root)).rejects.toThrow("safety");
  });
  it("protects download with signed-in pilot access and private headers, without creating a grant",async()=>{
    mocks.user.mockResolvedValue(null);expect((await GET()).status).toBe(401);
    mocks.user.mockResolvedValue({email:"owner@example.test"});mocks.allowed.mockReturnValue(false);expect((await GET()).status).toBe(403);
    mocks.allowed.mockReturnValue(true);const response=await GET();expect(response.status).toBe(200);expect(response.headers.get("content-type")).toBe("application/zip");expect(response.headers.get("cache-control")).toBe("private, no-store");expect(response.headers.get("x-content-type-options")).toBe("nosniff");expect(response.headers.get("content-disposition")).toContain("CreatorCrew-Pro-Starter.zip");expect(readZip(Buffer.from(await response.arrayBuffer())).size).toBe(STARTER_KIT_FILES.length+2);
  });
});
