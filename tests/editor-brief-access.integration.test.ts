import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {testDNA} from "./fixtures/crew-plan";
import {EMPTY_MEDIA_HANDOFF} from "@/domain/media-handoff";
import {editorCanReadBrief,editorEmail,type EditorBriefAccessSave} from "@/domain/editor-brief-access";
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>,user:null as null|{id:string;email:string;emailVerified:boolean},external:vi.fn(()=>{throw new Error("External access is forbidden in editor tests");})}));
vi.mock("server-only",()=>({}));vi.mock("@/db/client",()=>({get db(){return state.db;},databaseConfigured:true}));vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
import {loadEditorBriefAccessForOwner,loadEditorHandoffForViewer,saveEditorBriefAccessForOwner} from "@/data/editor-brief-access";
import {saveEditorBriefAccessAction} from "@/app/actions/editor-brief-access";
import {loadMediaHandoffForOwner} from "@/data/media-handoff";
let pg:PGlite,projectId:string,foreignId:string,channelId:string;
const owner={id:"brief-owner",email:"owner@example.test",emailVerified:true},editor={id:"brief-editor",email:"editor@example.test",emailVerified:true},foreign={id:"brief-foreign",email:"other@example.test",emailVerified:true};
const input=(changes:Partial<EditorBriefAccessSave>={}):EditorBriefAccessSave=>({projectId,expectedAccessId:null,requestId:randomUUID(),reviewAcknowledged:true,mutation:{operation:"grant",email:editor.email},...changes});
beforeAll(async()=>{pg=new PGlite();for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));state.db=drizzle(pg,{schema});vi.stubGlobal("fetch",state.external);},30_000);
beforeEach(async()=>{
 await pg.exec('TRUNCATE "user" CASCADE');state.user=owner;state.external.mockClear();vi.stubEnv("CREATOR_EDITOR_SHARING_ENABLED","false");
 await state.db.insert(schema.users).values([owner,editor,foreign].map(user=>({...user,name:user.id})));
 const channels=await state.db.insert(schema.channels).values([{userId:owner.id,name:"Owner",dna:testDNA},{userId:foreign.id,name:"Foreign",dna:testDNA}]).returning();channelId=channels[0].id;
 const projects=await state.db.insert(schema.projects).values(channels.map(channel=>({channelId:channel.id,title:"Private editing project",originalIdea:"An authentic food video",stage:"edit" as const,nextAction:"Edit"}))).returning();projectId=projects[0].id;foreignId=projects[1].id;
 await state.db.insert(schema.artifacts).values({projectId,kind:"media_handoff",revision:1,approved:false,payload:{version:1,requestId:randomUUID(),handoff:{...EMPTY_MEDIA_HANDOFF,brief:"Owner-saved editing brief, not the owner's entire workspace.",rawFolderUrl:"https://drive.google.com/drive/folders/rawFolder123456789",exportsFolderUrl:"https://drive.google.com/drive/folders/exportsFolder123456789"}}});
});
afterAll(async()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();await pg.close();});
async function grant(){vi.stubEnv("CREATOR_EDITOR_SHARING_ENABLED","true");const result=await saveEditorBriefAccessAction(input());if(!result.ok)throw new Error(result.error);return result.saved;}
describe("read-only editor brief authorization",()=>{
 it("requires explicit feature enablement and creates no invitation, grant or external call by default",async()=>{
  expect((await saveEditorBriefAccessAction(input())).ok).toBe(false);expect(await state.db.select().from(schema.artifacts)).toHaveLength(1);expect(await loadEditorHandoffForViewer(editor,projectId)).toBeNull();expect(state.external).not.toHaveBeenCalled();
 });
 it("lets the owner preview without enabling sharing but gives an unrelated verified user nothing",async()=>{
  expect((await loadEditorHandoffForViewer(owner,projectId))?.ownerPreview).toBe(true);expect(await loadEditorHandoffForViewer(editor,projectId)).toBeNull();expect(await loadEditorHandoffForViewer(owner,foreignId)).toBeNull();
 });
 it("grants only the exact project/channel brief to a named verified identity and returns a minimal DTO",async()=>{
  await grant();const view=await loadEditorHandoffForViewer(editor,projectId);expect(view?.handoff.brief).toContain("Owner-saved");expect(view?.ownerPreview).toBe(false);expect(Object.keys(view!).sort()).toEqual(["handoff","ownerPreview","project"]);expect(Object.keys(view!.project).sort()).toEqual(["id","title"]);
  expect(await loadEditorHandoffForViewer(foreign,projectId)).toBeNull();expect(await loadEditorHandoffForViewer({...editor,emailVerified:false},projectId)).toBeNull();expect(await loadEditorHandoffForViewer(editor,foreignId)).toBeNull();expect(await loadMediaHandoffForOwner(editor.id,projectId)).toBeNull();expect(state.external).not.toHaveBeenCalled();
 });
 it("rejects signed-out, unverified-owner, cross-owner, self and unacknowledged grants",async()=>{
  vi.stubEnv("CREATOR_EDITOR_SHARING_ENABLED","true");state.user=null;expect((await saveEditorBriefAccessAction(input())).ok).toBe(false);state.user={...owner,emailVerified:false};expect((await saveEditorBriefAccessAction(input())).ok).toBe(false);state.user=foreign;expect((await saveEditorBriefAccessAction(input())).ok).toBe(false);state.user=owner;
  expect((await saveEditorBriefAccessAction(input({mutation:{operation:"grant",email:owner.email}}))).ok).toBe(false);expect((await saveEditorBriefAccessAction({...input(),reviewAcknowledged:false})).ok).toBe(false);expect(await state.db.select().from(schema.artifacts)).toHaveLength(1);
 });
 it("revokes immediately, including while the deployment sharing flag is off",async()=>{
  const saved=await grant();vi.stubEnv("CREATOR_EDITOR_SHARING_ENABLED","false");expect(await loadEditorHandoffForViewer(editor,projectId)).toBeNull();
  expect((await saveEditorBriefAccessAction(input({expectedAccessId:saved.id,mutation:{operation:"revoke",grantId:saved.grants[0].id}}))).ok).toBe(true);vi.stubEnv("CREATOR_EDITOR_SHARING_ENABLED","true");expect(await loadEditorHandoffForViewer(editor,projectId)).toBeNull();expect((await loadEditorBriefAccessForOwner(owner.id,projectId))?.saved?.grants[0].revokedAt).not.toBeNull();
 });
 it("preserves access against stale tabs, changed retry content and forged project/channel binding",async()=>{
  vi.stubEnv("CREATOR_EDITOR_SHARING_ENABLED","true");const value=input(),first=await saveEditorBriefAccessAction(value),retry=await saveEditorBriefAccessAction(value);expect(first.ok&&retry.ok&&first.saved.id===retry.saved.id).toBe(true);
  expect((await saveEditorBriefAccessAction(input())).ok).toBe(false);expect((await saveEditorBriefAccessAction({...value,mutation:{operation:"grant",email:foreign.email}})).ok).toBe(false);
  const [record]=await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"editor_brief_access"));
  expect(editorCanReadBrief(record.payload,{projectId:foreignId,channelId},editor)).toBe(false);expect(editorCanReadBrief(record.payload,{projectId,channelId:randomUUID()},editor)).toBe(false);
 });
 it("normalizes verified email comparison, rejects malformed input and does not grant additional capabilities",async()=>{
  expect(editorEmail.parse("  EDITOR@example.test ")).toBe(editor.email);await grant();expect(await loadEditorHandoffForViewer({...editor,email:"EDITOR@example.test"},projectId)).not.toBeNull();
  state.user=editor;expect((await saveEditorBriefAccessAction(input())).ok).toBe(false);expect((await saveEditorBriefAccessForOwner(owner,{...input(),mutation:{operation:"grant",email:"not-email"}})).ok).toBe(false);expect(await state.db.select().from(schema.jobs)).toHaveLength(0);expect(await state.db.select().from(schema.publications)).toHaveLength(0);
 });
});
