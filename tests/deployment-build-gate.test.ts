import {afterEach,describe,expect,it} from "vitest";
import {mkdtemp,mkdir,readFile,rm,writeFile} from "node:fs/promises";
import {dirname,join,resolve,sep} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {STARTER_KIT_FILES} from "@/assistant/starter-kit";

const execute=promisify(execFile),base=resolve(".qa-temp"),temporary:string[]=[];
afterEach(async()=>{for(const folder of temporary.splice(0)){if(!folder.startsWith(base+sep+"trace-gate-"))throw new Error("Unsafe test cleanup");await rm(folder,{recursive:true,force:true});}});
async function fixture(extra:string[]=[]){
 await mkdir(base,{recursive:true});const root=await mkdtemp(join(base,"trace-gate-"));temporary.push(root);
 const trace=join(root,".next/server/app/api/assistant/starter-kit/route.js.nft.json");await mkdir(dirname(trace),{recursive:true});
 await writeFile(trace,JSON.stringify({version:1,files:[...STARTER_KIT_FILES,...extra].map(file=>resolve(root,"assistant-client",file))}));return root;
}
describe("production starter manifest is a build gate",()=>{
 it("runs the exact trace check from local and Vercel build configuration",async()=>{
  const pkg=JSON.parse(await readFile("package.json","utf8")),config=JSON.parse(await readFile("vercel.json","utf8"));
  expect(pkg.scripts.build).toBe("next build && node scripts/check-assistant-starter-trace.mjs && node scripts/check-companion-trace.mjs");expect(config.buildCommand).toBe("npm run build");
  const ignore=await readFile(".vercelignore","utf8");expect(ignore).toContain("!scripts/check-assistant-starter-trace.mjs");expect(ignore).not.toContain("!assistant-client/skills/**");expect(ignore).toContain("!assistant-client/skills/creatorcrew/SKILL.md");
  expect(ignore).toContain("!scripts/check-companion-trace.mjs");
 });
 it("passes an exact eight-file runtime trace",async()=>{
  const cwd=await fixture();const result=await execute(process.execPath,[resolve("scripts/check-assistant-starter-trace.mjs")],{cwd});expect(result.stdout).toContain("exactly 8 approved files");
 });
 it.each([".private/future-token.json","skills/creatorcrew/accidental-note.md","skills/another-skill/SKILL.md","workspace/future.json"])("fails a build with an extra starter neighbour: %s",async extra=>{
  const cwd=await fixture([extra]);await expect(execute(process.execPath,[resolve("scripts/check-assistant-starter-trace.mjs")],{cwd})).rejects.toMatchObject({code:1});
 });
});
