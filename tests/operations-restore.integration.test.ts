import {afterAll,beforeAll,expect,it,vi} from "vitest";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {drizzle} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {encodeStoredToken,decodeStoredToken} from "@/db/encrypted-text";
import {testDNA,testPlan} from "./fixtures/crew-plan";

// Physical backup/restore of SYNTHETIC data only. No connection string is read,
// no production database is touched, and this is not a managed-cloud PITR test.
vi.mock("server-only",()=>({}));
const output=new URL("../docs/operations-drill/",import.meta.url);
let source:PGlite,restored:PGlite;
let projectId:string,postId:string,secret:string,digest:string;
let before:string,bytes:number,restoreMs:number;
const hash=(value:Uint8Array)=>createHash("sha256").update(value).digest("hex");
async function snapshot(pg:PGlite){
  const result:Record<string,unknown>={};
  for(const table of ["user","session","account","channels","projects","artifacts","evidence","ai_connections","platform_connections","jobs","publications","comments","performance_snapshots","radar_runs"]){
    result[table]=(await pg.query(`select to_jsonb(t) as row from "${table}" t order by id`)).rows;
  }
  return JSON.stringify(result);
}
beforeAll(async()=>{
  vi.stubEnv("ENCRYPTION_KEY",Buffer.alloc(32,23).toString("base64"));
  vi.stubGlobal("fetch",()=>{throw new Error("Network is forbidden during the synthetic restore drill");});
  source=new PGlite();
  for(const file of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await source.exec(await readFile(new URL(`../drizzle/${file}`,import.meta.url),"utf8"));
  const db=drizzle(source,{schema});
  await db.insert(schema.users).values({id:"restore-owner",name:"Synthetic owner",email:"restore@creatorcrew.test"});
  secret=encodeStoredToken("synthetic-token-never-valid-with-a-provider");
  await db.insert(schema.accounts).values({id:"restore-account",accountId:"synthetic-google",providerId:"google",userId:"restore-owner",accessToken:"synthetic-oauth-token",scope:"synthetic-scope"});
  await db.insert(schema.sessions).values({id:"restore-session",userId:"restore-owner",token:"synthetic-session",expiresAt:new Date("2030-01-01T00:00:00Z")});
  const [channel]=await db.insert(schema.channels).values({userId:"restore-owner",name:testDNA.channelName,dna:testDNA}).returning();
  const [project]=await db.insert(schema.projects).values({channelId:channel.id,title:"SYNTHETIC RESTORE DRILL",originalIdea:"No real creator data",stage:"learn",revision:3,nextAction:"Verify restored state"}).returning();projectId=project.id;
  await db.insert(schema.artifacts).values([{projectId,kind:"master_plan",revision:2,approved:false,payload:testPlan},{projectId,kind:"master_plan",revision:3,approved:true,payload:testPlan},{projectId,kind:"learning_review",revision:1,approved:false,payload:{source:"synthetic"}}]);
  const [post]=await db.insert(schema.publications).values({projectId,platform:"instagram",status:"published",package:testPlan.packages[1],externalPostId:"synthetic-confirmed-post",externalUrl:"https://www.instagram.com/reel/synthetic/",publishedAt:new Date()}).returning();postId=post.id;
  await db.insert(schema.comments).values({publicationId:postId,externalCommentId:"synthetic-comment",authorName:"Fictional viewer",body:"A local-only question",replyDraft:"Saved draft, not sent"});
  await db.insert(schema.performanceSnapshots).values({publicationId:postId,capturedAt:new Date(),sourceStatus:"verified:synthetic",metrics:{views:42,saves:3,shares:2}});
  await db.insert(schema.platformConnections).values({channelId:channel.id,platform:"instagram",encryptedTokens:secret,status:"connected",scopes:[]});
  await db.insert(schema.jobs).values([
    {projectId,type:"release_story",status:"queued",idempotencyKey:"synthetic-story-once",input:{},output:{phase:"waiting_for_public_post"}},
    {projectId,type:"post_reply",status:"completed",idempotencyKey:"synthetic-reply-once",input:{},output:{replyId:"synthetic-provider-receipt"}},
    {projectId,type:"requested_link_dm",status:"needs_review",idempotencyKey:"synthetic-dm-once",input:{},output:{messageId:"synthetic-uncertain-receipt"}},
  ]);
  before=await snapshot(source);
  const archive=new Uint8Array(await (await source.dumpDataDir("gzip")).arrayBuffer());
  bytes=archive.byteLength;digest=hash(archive);
  await mkdir(output,{recursive:true});await writeFile(new URL("synthetic-backup.tar.gz",output),archive);
  await source.close();
  const stored=await readFile(new URL("synthetic-backup.tar.gz",output));expect(hash(stored)).toBe(digest);
  const started=performance.now();restored=new PGlite({loadDataDir:new Blob([stored])});await restored.waitReady;restoreMs=Math.round(performance.now()-started);
},30_000);
afterAll(async()=>{
  await restored?.close();vi.unstubAllGlobals();vi.unstubAllEnvs();
});
it("restores every migrated application table and its exact persisted contents",async()=>{
  expect(await snapshot(restored)).toBe(before);
});
it("preserves reviewed revisions, reply drafts, receipts and missing watch-time",async()=>{
  const db=drizzle(restored,{schema});
  expect((await db.select().from(schema.projects))[0]).toMatchObject({id:projectId,revision:3,stage:"learn"});
  expect((await db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"master_plan"))).map(row=>[row.revision,row.approved])).toEqual([[2,false],[3,true]]);
  expect((await db.select().from(schema.comments))[0]).toMatchObject({replyDraft:"Saved draft, not sent",replied:false});
  expect((await db.select().from(schema.performanceSnapshots))[0].metrics).not.toHaveProperty("watchTimeSeconds");
  expect((await db.select().from(schema.jobs).where(eq(schema.jobs.idempotencyKey,"synthetic-reply-once")))[0].output).toMatchObject({replyId:"synthetic-provider-receipt"});
  expect((await db.select().from(schema.jobs).where(eq(schema.jobs.idempotencyKey,"synthetic-dm-once")))[0]).toMatchObject({status:"needs_review",output:{messageId:"synthetic-uncertain-receipt"}});
});
it("retains database duplicate protection and foreign-key integrity after restore",async()=>{
  const db=drizzle(restored,{schema});
  await db.insert(schema.jobs).values({projectId,type:"post_reply",status:"queued",idempotencyKey:"synthetic-reply-once",input:{}}).onConflictDoNothing();
  expect(await db.select().from(schema.jobs)).toHaveLength(3);
  await expect(db.insert(schema.comments).values({publicationId:"00000000-0000-4000-8000-000000000001",externalCommentId:"orphan",authorName:"Synthetic",body:"Cannot save"})).rejects.toThrow();
  expect((await db.select().from(schema.publications))[0].id).toBe(postId);
});
it("requires the separately retained encryption key and produces a bounded evidence report",async()=>{
  const db=drizzle(restored,{schema});
  const [connection]=await db.select().from(schema.platformConnections);
  expect(decodeStoredToken(connection.encryptedTokens!)).toBe("synthetic-token-never-valid-with-a-provider");
  vi.stubEnv("ENCRYPTION_KEY",Buffer.alloc(32,24).toString("base64"));
  expect(()=>decodeStoredToken(connection.encryptedTokens!)).toThrow();
  const report={checkedAt:new Date().toISOString(),scope:"synthetic local physical backup/restore only",archiveBytes:bytes,sha256:digest,restoreMs,checks:4,
    productionDatabaseAccessed:false,externalRequests:0,limits:["Not a managed PostgreSQL backup or PITR test","Does not include Blob media bytes","No production encryption key or secret was exported","Restore must remain paused until remote receipts and queues are reconciled"]};
  await writeFile(new URL("restore-report.json",output),JSON.stringify(report,null,2)+"\n");
});
