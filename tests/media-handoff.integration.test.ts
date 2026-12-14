import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {testDNA,testPlan} from "./fixtures/crew-plan";
import {EMPTY_MEDIA_HANDOFF,type MediaHandoffSave} from "@/domain/media-handoff";
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>,user:null as null|{id:string;email:string},external:vi.fn(()=>{throw new Error("External Drive, AI and provider calls are forbidden");})}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({get db(){return state.db;},databaseConfigured:true}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
import {loadMediaHandoffForOwner,saveMediaHandoffForOwner} from "@/data/media-handoff";
import {saveMediaHandoffAction} from "@/app/actions/media-handoff";
let pg:PGlite,projectId:string,foreignProjectId:string;
const owner={id:"media-owner",email:"owner@example.test"},other={id:"media-other",email:"other@example.test"};
const input=(changes:Partial<MediaHandoffSave>={}):MediaHandoffSave=>({projectId,expectedHandoffId:null,requestId:randomUUID(),handoff:{...EMPTY_MEDIA_HANDOFF,brief:"Natural reactions, opening hook and truthful ending."},...changes});
// Allow the isolated WASM database migrations to initialize under parallel load.
beforeAll(async()=>{pg=new PGlite();for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));state.db=drizzle(pg,{schema});vi.stubGlobal("fetch",state.external);},30_000);
beforeEach(async()=>{
  await pg.exec('TRUNCATE "user" CASCADE');state.user=owner;state.external.mockClear();
  await state.db.insert(schema.users).values([owner,other].map(user=>({...user,name:user.id,emailVerified:true})));
  const channels=await state.db.insert(schema.channels).values([{userId:owner.id,name:"Owner",dna:testDNA},{userId:other.id,name:"Foreign",dna:testDNA}]).returning();
  const projects=await state.db.insert(schema.projects).values(channels.map(channel=>({channelId:channel.id,title:"Existing video",originalIdea:"Film the real food and reactions.",stage:"edit" as const,nextAction:"Upload final cut"}))).returning();projectId=projects[0].id;foreignProjectId=projects[1].id;
});
afterAll(async()=>{vi.unstubAllGlobals();await pg.close();});
describe("real owner-scoped handoff storage",()=>{
  it("offers only this owner's current approved plan without saving or replacing the human brief",async()=>{
    const saved=await saveMediaHandoffAction(input());expect(saved.ok).toBe(true);
    const [plan]=await state.db.insert(schema.artifacts).values({projectId,kind:"master_plan",revision:1,approved:true,payload:testPlan}).returning();
    await state.db.insert(schema.artifacts).values({projectId:foreignProjectId,kind:"master_plan",revision:5,approved:true,payload:{...testPlan,selectedHook:"Foreign private opening"}});
    const loaded=await loadMediaHandoffForOwner(owner.id,projectId);
    expect(loaded?.approvedBrief?.artifactId).toBe(plan.id);expect(loaded?.approvedBrief?.text).toContain(testPlan.selectedHook);
    expect(loaded?.approvedBrief?.text).not.toContain("Foreign private opening");
    expect(loaded?.saved?.handoff.brief).toContain("Natural reactions");
    expect((await state.db.select().from(schema.artifacts)).filter(row=>row.kind==="media_handoff")).toHaveLength(1);
    expect(await loadMediaHandoffForOwner(other.id,projectId)).toBeNull();expect(state.external).not.toHaveBeenCalled();
  });
  it("withdraws the optional import when a newer plan needs approval",async()=>{
    await state.db.insert(schema.artifacts).values([{projectId,kind:"master_plan",revision:1,approved:true,payload:testPlan},{projectId,kind:"master_plan",revision:2,approved:false,payload:testPlan}]);
    expect((await loadMediaHandoffForOwner(owner.id,projectId))?.approvedBrief).toBeNull();
    expect(await state.db.select().from(schema.jobs)).toHaveLength(0);expect(state.external).not.toHaveBeenCalled();
  });
  it("persists optional metadata and refresh loads it without changing workflow or granting approval",async()=>{
    const before=(await state.db.select().from(schema.projects).where(eq(schema.projects.id,projectId)))[0];
    const saved=await saveMediaHandoffAction(input());expect(saved.ok).toBe(true);const loaded=await loadMediaHandoffForOwner(owner.id,projectId);expect(loaded?.saved?.handoff.brief).toContain("Natural reactions");
    const records=await state.db.select().from(schema.artifacts);expect(records).toHaveLength(1);expect(records[0].kind).toBe("media_handoff");expect(records[0].approved).toBe(false);
    expect((await state.db.select().from(schema.projects).where(eq(schema.projects.id,projectId)))[0]).toEqual(before);expect(await state.db.select().from(schema.jobs)).toHaveLength(0);expect(await state.db.select().from(schema.publications)).toHaveLength(0);expect(state.external).not.toHaveBeenCalled();
  });
  it("does not expose or mutate another owner's handoff through forged project IDs",async()=>{
    expect((await saveMediaHandoffAction(input())).ok).toBe(true);
    expect(await loadMediaHandoffForOwner(other.id,projectId)).toBeNull();expect(await loadMediaHandoffForOwner(owner.id,foreignProjectId)).toBeNull();
    state.user=other;expect((await saveMediaHandoffAction(input())).ok).toBe(false);expect((await state.db.select().from(schema.artifacts))).toHaveLength(1);
  });
  it("records a creator's manual review without approving media or publication",async()=>{
    const result=await saveMediaHandoffAction(input({handoff:{...EMPTY_MEDIA_HANDOFF,brief:"Keep the real opening and authentic food reactions.",rawFolderUrl:"https://drive.google.com/drive/folders/rawFolder123456789",exportsFolderUrl:"https://drive.google.com/drive/folders/exportFolder123456789",status:"creator_reviewed",restrictedSharingAcknowledged:true,creatorReviewAcknowledged:true}}));
    expect(result.ok).toBe(true);const records=await state.db.select().from(schema.artifacts);expect(records).toHaveLength(1);expect(records[0].approved).toBe(false);expect(records[0].kind).toBe("media_handoff");expect(await state.db.select().from(schema.publications)).toHaveLength(0);expect(state.external).not.toHaveBeenCalled();
  });
  it("rejects signed-out writes and malformed identifiers without changes",async()=>{
    state.user=null;expect((await saveMediaHandoffAction(input())).ok).toBe(false);state.user=owner;expect((await saveMediaHandoffAction({...input(),projectId:"not-a-uuid"})).ok).toBe(false);expect(await state.db.select().from(schema.artifacts)).toHaveLength(0);
  });
  it("preserves later human edits against stale tabs",async()=>{
    const first=await saveMediaHandoffAction(input());expect(first.ok).toBe(true);if(!first.ok)throw new Error();
    const update=await saveMediaHandoffAction(input({expectedHandoffId:first.saved.id,handoff:{...first.saved.handoff,creatorNotes:"Newer creator feedback"}}));expect(update.ok).toBe(true);
    const stale=await saveMediaHandoffAction(input({expectedHandoffId:first.saved.id}));expect(stale.ok).toBe(false);expect((await loadMediaHandoffForOwner(owner.id,projectId))?.saved?.handoff.creatorNotes).toBe("Newer creator feedback");
  });
  it("confirms an interrupted same-content retry once and rejects changed request content",async()=>{
    const value=input();const first=await saveMediaHandoffAction(value);const retry=await saveMediaHandoffAction(value);expect(first.ok&&retry.ok&&first.saved.id===retry.saved.id).toBe(true);expect(await state.db.select().from(schema.artifacts)).toHaveLength(1);
    expect((await saveMediaHandoffAction({...value,handoff:{...value.handoff,brief:"Changed hidden save content"}})).ok).toBe(false);
  });
  it("leaves malformed historic handoff records intact",async()=>{
    const [record]=await state.db.insert(schema.artifacts).values({projectId,kind:"media_handoff",revision:1,payload:{futureVersion:99},approved:false}).returning();
    expect((await loadMediaHandoffForOwner(owner.id,projectId))?.unreadableRecord).toBe(true);expect((await saveMediaHandoffForOwner(owner.id,input({expectedHandoffId:record.id}))).ok).toBe(false);expect(await state.db.select().from(schema.artifacts)).toHaveLength(1);
  });
});
