import {beforeAll,beforeEach,afterAll,afterEach,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import * as schema from "@/db/schema";
import {testDNA,testPlan} from "./fixtures/crew-plan";
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>,network:vi.fn(()=>{throw new Error("No network permitted in hub reads");})}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({databaseConfigured:true,get db(){return state.db;}}));
import {loadWorkspaceHub} from "@/data/workspace-hub";
import {loadHome} from "@/data/home";
vi.mock("@/lib/current-user",()=>({currentUser:async()=>({id:"hub-owner",name:"Owner"})}));
let pg:PGlite,channel:string,otherChannel:string,foreignChannel:string,project:string,foreignProject:string;
beforeAll(async()=>{pg=new PGlite();for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));state.db=drizzle(pg,{schema});},30_000);
beforeEach(async()=>{
 await pg.exec('TRUNCATE "user" CASCADE');vi.stubGlobal("fetch",state.network);state.network.mockClear();
 await state.db.insert(schema.users).values([{id:"hub-owner",name:"Owner",email:"owner@example.test"},{id:"hub-foreign",name:"Other",email:"other@example.test"}]);
 const cs=await state.db.insert(schema.channels).values([{userId:"hub-owner",name:"My channel",dna:testDNA},{userId:"hub-owner",name:"Other owned channel",dna:testDNA},{userId:"hub-foreign",name:"FOREIGN PRIVATE CHANNEL",dna:testDNA}]).returning();
 [channel,otherChannel,foreignChannel]=cs.map(row=>row.id);
 const ps=await state.db.insert(schema.projects).values([{channelId:channel,title:"My idea",originalIdea:"Synthetic",nextAction:"Plan"},{channelId:foreignChannel,title:"FOREIGN PRIVATE VIDEO",originalIdea:"Synthetic",nextAction:"Plan"}]).returning();[project,foreignProject]=ps.map(row=>row.id);
 await state.db.insert(schema.platformConnections).values([{channelId:channel,platform:"instagram",status:"connected",encryptedTokens:"NOT_A_TOKEN_NEVER_DECRYPT",scopes:["basic"]},{channelId:foreignChannel,platform:"instagram",status:"connected",encryptedTokens:"FOREIGN_TOKEN_NEVER_READ"}]);
 await state.db.insert(schema.accounts).values({id:"google-account",userId:"hub-owner",accountId:"synthetic-google-id",providerId:"google",scope:"openid email profile https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl"});
 await state.db.insert(schema.publications).values([{projectId:project,platform:"youtube",status:"scheduled_pending",scheduledFor:new Date("2026-11-10T14:30:00Z"),package:testPlan.packages[0]},{projectId:foreignProject,platform:"youtube",status:"scheduled",scheduledFor:new Date("2026-11-10T14:30:00Z"),package:testPlan.packages[0]}]);
});
afterEach(()=>vi.unstubAllGlobals());afterAll(async()=>{await pg.close();});
it("reads only the selected owner's accounts and calendar without tokens or network",async()=>{
 const data=await loadWorkspaceHub("hub-owner","connections",project,channel);expect(data).toMatchObject({available:true,google:{connected:true,analytics:false}});
 const text=JSON.stringify(data);expect(text).not.toContain("FOREIGN");expect(text).not.toContain("NOT_A_TOKEN");expect(text).not.toContain("encryptedTokens");expect(state.network).not.toHaveBeenCalled();
 const growth=await loadWorkspaceHub("hub-owner","growth",project);expect("available" in growth&&growth.available&&growth.calendar).toEqual([expect.objectContaining({title:"My idea",status:"scheduled_pending"})]);
});
it("rejects foreign channel/project and conflicting owned context without fallback",async()=>{
 expect(await loadWorkspaceHub("hub-owner","planning",foreignProject)).toEqual({missing:true});
 expect(await loadWorkspaceHub("hub-owner","connections",undefined,foreignChannel)).toEqual({missing:true});
 expect(await loadWorkspaceHub("hub-owner","planning",project,otherChannel)).toEqual({missing:true});
});
it("does not create or change projects, publications, connections or worker jobs on any hub",async()=>{
 const before=await pg.query("select (select count(*) from projects) projects,(select count(*) from publications) publications,(select count(*) from jobs) jobs,(select count(*) from platform_connections) connections");
 for(const section of ["connections","ideas","planning","publishing","growth"] as const)expect(await loadWorkspaceHub("hub-owner",section,project)).toMatchObject({available:true});
 const after=await pg.query("select (select count(*) from projects) projects,(select count(*) from publications) publications,(select count(*) from jobs) jobs,(select count(*) from platform_connections) connections");
 expect(after.rows).toEqual(before.rows);expect(state.network).not.toHaveBeenCalled();
});
it("keeps Home a fast saved-permission read without provider token refresh",async()=>{
 const home=await loadHome();expect(home.connections).toBe(2);expect(home.channel?.id).toBe(channel);expect(state.network).not.toHaveBeenCalled();
});
