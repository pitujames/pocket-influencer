import {beforeAll,beforeEach,afterAll,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {testDNA,testPlan} from "./fixtures/crew-plan";
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>,user:{id:"visibility-owner"} as {id:string}|null,token:vi.fn(),observe:vi.fn(),network:vi.fn(()=>{throw new Error("No external network in this suite");})}));
vi.mock("server-only",()=>({}));vi.mock("@/db/client",()=>({databaseConfigured:true,get db(){return state.db;}}));vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/integrations/publish-context",()=>({connectedPlatformToken:state.token}));vi.mock("@/integrations/facebook-visibility",()=>({readFacebookVisibility:state.observe}));
import {checkFacebookVisibilityAction} from "@/app/actions/facebook-visibility";
let pg:PGlite,channelId:string,projectId:string,foreignProject:string,postId:string;
beforeAll(async()=>{pg=new PGlite();for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));state.db=drizzle(pg,{schema});},30_000);
beforeEach(async()=>{
 await pg.exec('TRUNCATE "user" CASCADE');state.user={id:"visibility-owner"};vi.clearAllMocks();vi.stubGlobal("fetch",state.network);
 await state.db.insert(schema.users).values([{id:"visibility-owner",name:"Owner",email:"owner@example.test"},{id:"visibility-other",name:"Other",email:"other@example.test"}]);
 const rows=await state.db.insert(schema.channels).values([{userId:"visibility-owner",name:"Owner",dna:testDNA},{userId:"visibility-other",name:"Other",dna:testDNA}]).returning();channelId=rows[0].id;
 const projects=await state.db.insert(schema.projects).values([{channelId,title:"Synthetic upload",originalIdea:"No live video",stage:"publish",nextAction:"Check"},{channelId:rows[1].id,title:"Foreign",originalIdea:"Private",nextAction:"Review"}]).returning();projectId=projects[0].id;foreignProject=projects[1].id;
 const[post]=await state.db.insert(schema.publications).values({projectId,platform:"facebook",status:"needs_review",externalPostId:"original-video",externalUrl:"https://www.facebook.com/original-video",package:testPlan.packages[0]}).returning();postId=post.id;
 state.token.mockResolvedValue({accessToken:"synthetic-not-valid",externalAccountId:"synthetic-page"});state.observe.mockResolvedValue({known:true,published:true,failed:false});
});
afterAll(async()=>{vi.unstubAllGlobals();await pg.close();});
const saved=async()=>(await state.db.select().from(schema.publications).where(eq(schema.publications.id,postId)))[0];
it("confirms the original owned upload without uploading, duplicating or sending anything",async()=>{
 expect((await checkFacebookVisibilityAction({projectId})).ok).toBe(true);expect(await saved()).toMatchObject({status:"published",externalPostId:"original-video"});expect(await state.db.select().from(schema.publications)).toHaveLength(1);expect(state.observe).toHaveBeenCalledExactlyOnceWith("original-video","synthetic-not-valid");expect(state.network).not.toHaveBeenCalled();
});
it("never reads another creator's token or an invalid/signed-out project",async()=>{
 expect((await checkFacebookVisibilityAction({projectId:foreignProject})).ok).toBe(false);expect((await checkFacebookVisibilityAction({projectId:"invalid"})).ok).toBe(false);state.user=null;expect((await checkFacebookVisibilityAction({projectId})).ok).toBe(false);expect(state.token).not.toHaveBeenCalled();expect(state.observe).not.toHaveBeenCalled();
});
it("keeps a known processing upload separate from a confirmed public video",async()=>{
 state.observe.mockResolvedValue({known:true,published:false,failed:false});const result=await checkFacebookVisibilityAction({projectId});expect(result.ok&&result.message).toContain("still processing");expect(await saved()).toMatchObject({status:"processing",externalPostId:"original-video",publishedAt:null});
});
it("does not change a receipt when the provider cannot supply public status",async()=>{
 const before=await saved();state.observe.mockResolvedValue({known:false,published:false,failed:false});expect((await checkFacebookVisibilityAction({projectId})).ok).toBe(false);expect(await saved()).toEqual(before);
});
it("sanitizes a provider failure without losing or resending the upload",async()=>{
 state.observe.mockRejectedValue(new Error("sensitive-provider-detail"));const result=await checkFacebookVisibilityAction({projectId});expect(result.ok).toBe(false);expect(JSON.stringify(result)).not.toContain("sensitive-provider-detail");expect(await saved()).toMatchObject({status:"needs_review",externalPostId:"original-video"});expect(state.network).not.toHaveBeenCalled();
});
it("cannot overwrite a different receipt saved while the read was in flight",async()=>{
 state.observe.mockImplementation(async()=>{await state.db.update(schema.publications).set({externalPostId:"new-receipt"}).where(eq(schema.publications.id,postId));return{known:true,published:true,failed:false};});expect((await checkFacebookVisibilityAction({projectId})).ok).toBe(false);expect(await saved()).toMatchObject({status:"needs_review",externalPostId:"new-receipt"});
});
it("rechecks ownership after the remote read before updating saved evidence",async()=>{
 state.observe.mockImplementation(async()=>{await state.db.update(schema.channels).set({userId:"visibility-other"}).where(eq(schema.channels.id,channelId));return{known:true,published:true,failed:false};});expect((await checkFacebookVisibilityAction({projectId})).ok).toBe(false);expect((await saved()).status).toBe("needs_review");
});
it("preserves a future native schedule and explains that the public release is unconfirmed",async()=>{
 const due=new Date(Date.now()+3600_000);await state.db.update(schema.publications).set({status:"scheduled",scheduledFor:due}).where(eq(schema.publications.id,postId));state.observe.mockResolvedValue({known:true,published:false,failed:false});const result=await checkFacebookVisibilityAction({projectId});expect(result.ok&&result.message).toContain("not confirmed a public release");expect(await saved()).toMatchObject({status:"scheduled",scheduledFor:due,externalPostId:"original-video"});
});
it("holds a previously public video that no longer has confirmed visibility",async()=>{
 await state.db.update(schema.publications).set({status:"published",publishedAt:new Date()}).where(eq(schema.publications.id,postId));state.observe.mockResolvedValue({known:true,published:false,failed:false});await checkFacebookVisibilityAction({projectId});expect(await saved()).toMatchObject({status:"needs_review",publishedAt:null,externalPostId:"original-video"});
});
it("requires a saved upload receipt before reading provider access",async()=>{
 await state.db.update(schema.publications).set({externalPostId:null}).where(eq(schema.publications.id,postId));expect((await checkFacebookVisibilityAction({projectId})).ok).toBe(false);expect(state.token).not.toHaveBeenCalled();
});
