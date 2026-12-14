import {afterEach,describe,expect,it,vi} from "vitest";
import {mkdtemp,mkdir,readFile,writeFile,rm,symlink} from "node:fs/promises";
import {join,resolve,sep} from "node:path";
import {prepareTask,validateTask} from "../assistant-client/antigravity-operator/prepare-task.mjs";
const base=resolve(".qa-temp"),folders=[];
const id="b6da92b1-84a0-4cfb-9f6c-f62a8aa9a7e1",project="0033f82e-af7f-4019-b427-243481b7e982";
const inspect=()=>({version:1,requestId:id,task:"inspect",channelName:"Synthetic channel",projectId:project,platforms:["instagram"],instructions:"Read the exact existing project. Do not change it.",timezone:"Asia/Kolkata",autoReplies:{enabled:false}});
async function fixture(value=inspect()){await mkdir(base,{recursive:true});const root=await mkdtemp(join(base,"native-operator-"));folders.push(root);await writeFile(join(root,"request.json"),JSON.stringify(value));return root;}
afterEach(async()=>{vi.unstubAllGlobals();for(const folder of folders.splice(0)){if(!folder.startsWith(base+sep+"native-operator-"))throw new Error("Unsafe cleanup");await rm(folder,{recursive:true,force:true,maxRetries:3,retryDelay:50});}});
describe("local native operator task packets",()=>{
 it("prepares a read-only brief, makes no network/model call, and reopens the same task without rewriting it",async()=>{
  const network=vi.fn(()=>{throw new Error("Forbidden network");});vi.stubGlobal("fetch",network);
  const root=await fixture(),first=await prepareTask(root,"request.json");expect(first).toMatchObject({reused:false,status:"prepared_not_executed",publicActions:0,modelCalls:0});
  const saved=await readFile(first.manifestFile,"utf8");const packet=JSON.parse(saved);expect(packet.task.platforms).toEqual(["instagram"]);expect(packet.media).toBeNull();expect(await readFile(first.briefFile,"utf8")).toContain("NOT published");
  expect(await prepareTask(root,"request.json")).toMatchObject({reused:true});expect(await readFile(first.manifestFile,"utf8")).toBe(saved);expect(network).not.toHaveBeenCalled();
 });
 it("keeps the exact local video untouched and detects a source change under an existing request ID",async()=>{
  const root=await fixture({...inspect(),task:"publish",videoPath:"final.mp4",publishAt:"now"});const original=Buffer.from("synthetic-media-only-not-an-actual-upload");await writeFile(join(root,"final.mp4"),original);
  const result=await prepareTask(root,"request.json"),packet=JSON.parse(await readFile(result.manifestFile,"utf8"));expect(packet.media).toMatchObject({path:"final.mp4",bytes:original.length,sha256:expect.stringMatching(/^[a-f0-9]{64}$/)});expect(await readFile(join(root,"final.mp4"))).toEqual(original);
  await writeFile(join(root,"final.mp4"),"different source");await expect(prepareTask(root,"request.json")).rejects.toThrow("different or edited");
 });
 it("does not replace a manually edited brief with an idempotent-looking request",async()=>{
  const root=await fixture(),first=await prepareTask(root,"request.json");await writeFile(first.briefFile,"creator-edited");await expect(prepareTask(root,"request.json")).rejects.toThrow("different or edited");expect(await readFile(first.briefFile,"utf8")).toBe("creator-edited");
 });
 it("refuses external paths and private configuration before opening input",async()=>{
  const root=await fixture();await expect(prepareTask(root,"../outside.json")).rejects.toThrow("inside");await expect(prepareTask(root,".private/connection.json")).rejects.toThrow("Private configuration");await expect(prepareTask(root,".env.local")).rejects.toThrow("Private configuration");
  await writeFile(join(root,"request.json"),JSON.stringify({...inspect(),task:"publish",videoPath:"../outside.mp4",publishAt:"now"}));await expect(prepareTask(root,"request.json")).rejects.toThrow("inside");
 });
 it("refuses linked output directories instead of reading or overwriting their targets",async()=>{
  const root=await fixture(),target=join(root,"manual");await mkdir(target);await writeFile(join(target,"keep.txt"),"keep");await mkdir(join(root,"output"));await symlink(target,join(root,"output","antigravity"),process.platform==="win32"?"junction":"dir");
  await expect(prepareTask(root,"request.json")).rejects.toThrow("Linked files");expect(await readFile(join(target,"keep.txt"),"utf8")).toBe("keep");
 });
 it("requires explicit destinations and a future zoned schedule without silently changing a missed time",()=>{
  const task={...inspect(),task:"publish",videoPath:"final.mp4",publishAt:"2030-01-01T20:00:00+05:30"};expect(validateTask(task,{now:new Date("2029-01-01Z")})).toMatchObject({publishAt:task.publishAt,platforms:["instagram"]});
  for(const publishAt of [undefined,"2030-01-01T20:00","2020-01-01T20:00:00+05:30"]){expect(()=>validateTask({...task,publishAt})).toThrow();}
  for(const platforms of [[],["all"],["instagram","instagram"],["x"]])expect(()=>validateTask({...task,platforms})).toThrow();
 });
 it("keeps read-only tasks non-delivering and refuses injected configuration/credentials",()=>{
  for(const extra of [{publishAt:"now"},{videoPath:"final.mp4"},{autoReplies:{enabled:true,style:"positive",until:"paused"}},{token:"do-not-import"}])expect(()=>validateTask({...inspect(),...extra})).toThrow();
  expect(()=>validateTask({...inspect(),instructions:`cc_assistant_${project}.${"a".repeat(43)}`})).toThrow("private credentials");
 });
 it("allows only explicit public requested-link rules and never first-liker DMs",()=>{
  const task={...inspect(),task:"engage",autoReplies:{enabled:true,style:"combined",until:"paused",keywords:["full","FULL","LINK"],link:"https://www.instagram.com/reel/Synthetic/"}};
  expect(validateTask(task).autoReplies.keywords).toEqual(["FULL","LINK"]);
  expect(()=>validateTask({...task,autoReplies:{...task.autoReplies,until:"2030-01-01"}})).toThrow();
  for(const link of ["http://example.com","https://localhost/link","https://127.0.0.1/file","https://example.com/?access_token=private"]){expect(()=>validateTask({...task,autoReplies:{...task.autoReplies,link}})).toThrow();}
  expect(()=>validateTask({...task,autoReplies:{...task.autoReplies,first50Likes:true}})).toThrow();
 });
});