import {afterAll,beforeAll,beforeEach,expect,it,vi} from "vitest";
import {createHash,randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {testDNA} from "./fixtures/crew-plan";
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>,file:{} as any,getFile:vi.fn(),newId:vi.fn(),start:vi.fn(),token:vi.fn(),del:vi.fn(),getBlob:vi.fn(),offset:vi.fn(),external:vi.fn(async(..._args:any[]):Promise<any>=>{throw new Error("Live traffic is forbidden in this test");})}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({get db(){return state.db;},databaseConfigured:true}));
vi.mock("@/data/drive-storage",()=>({driveStorageEnabled:()=>true,channelDriveToken:state.token}));
vi.mock("@vercel/blob",()=>({get:state.getBlob,del:state.del}));
vi.mock("@/integrations/drive-api",async()=>{const actual=await vi.importActual<typeof import("@/integrations/drive-api")>("@/integrations/drive-api");return{...actual,newDriveFileId:state.newId,startDriveUpload:state.start,getDriveFile:state.getFile,driveUploadOffset:state.offset,driveAbout:async()=>({user:{permissionId:"owner-drive",emailAddress:"storage@example.test"},storageQuota:{limit:String(100*1024**3),usage:"0"}}),ensureDriveProjectFolder:async()=>"DriveFolder12345"};});
import {prepareDriveUpload,completeDriveUpload} from "@/data/drive-uploads";
import {archiveWebsiteMaster,retireArchivedWebsiteCopy} from "@/data/drive-archive";
import {driveMasterForPath,reserveDriveEgress} from "@/integrations/drive-media";
import {publishingBundle} from "@/domain/publishing-source";
import {releaseFingerprint} from "@/integrations/release-context";
let pg:PGlite,project:string,foreign:string,channel:string,source:string,video:string;
const fileId="DriveMaster123456789",checksum="a".repeat(32);
beforeAll(async()=>{pg=new PGlite();for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));state.db=drizzle(pg,{schema});vi.stubEnv("ENCRYPTION_KEY",Buffer.alloc(32,9).toString("base64"));vi.stubGlobal("fetch",state.external);},30000);
beforeEach(async()=>{
 await pg.exec('TRUNCATE "user" CASCADE');vi.clearAllMocks();state.token.mockResolvedValue({accessToken:"fake-test-token",permissionId:"owner-drive"});state.newId.mockResolvedValue(fileId);state.start.mockResolvedValue("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=test-session");state.getFile.mockImplementation(async()=>state.file);state.del.mockResolvedValue(undefined);state.offset.mockReset().mockResolvedValue({complete:false,offset:0});state.getBlob.mockReset().mockImplementation(()=>{throw new Error("Unexpected website media read");});state.external.mockReset().mockImplementation(()=>{throw new Error("Unexpected network access");});
 await state.db.insert(schema.users).values([{id:"owner",name:"Owner",email:"owner@example.test",emailVerified:true},{id:"foreign",name:"Other",email:"other@example.test",emailVerified:true}]);
 const [ownChannel]=await state.db.insert(schema.channels).values({userId:"owner",name:testDNA.channelName,dna:testDNA}).returning();channel=ownChannel.id;
 const [otherChannel]=await state.db.insert(schema.channels).values({userId:"foreign",name:"Other channel",dna:testDNA}).returning();
 const rows=await state.db.insert(schema.projects).values([{channelId:channel,title:"Own video",originalIdea:"Factual source",stage:"publish",nextAction:"Review"},{channelId:otherChannel.id,title:"Other video",originalIdea:"Foreign source",stage:"edit",nextAction:"Upload"}]).returning();project=rows[0].id;foreign=rows[1].id;source=randomUUID();video=randomUUID();
 await state.db.insert(schema.artifacts).values([{id:source,projectId:project,kind:"direct_upload_brief",revision:1,approved:true,payload:{title:"Own video",description:"One factual finished episode with its complete original footage",language:"English"}},{id:video,projectId:project,kind:"final_video",revision:1,approved:true,payload:{pathname:`final/${project}/master.mp4`,contentType:"video/mp4",sourceArtifactId:source}}]);
 state.file={id:fileId,name:"master.mp4",size:"100",mimeType:"video/mp4",md5Checksum:checksum,appProperties:{creatorcrewProject:project,creatorcrewChannel:channel,creatorcrewSource:source}};
});
afterAll(async()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();await pg.close();});
const upload=()=>({projectId:project,requestId:randomUUID(),name:"master.mp4",size:100,contentType:"video/mp4" as const});
async function archiveJob(){
 const found=await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.projectId,project)),bundle=publishingBundle(found)!;
 await state.db.insert(schema.artifacts).values({projectId:project,kind:"release_approval",revision:1,approved:true,payload:{fingerprint:releaseFingerprint(bundle),destinations:[{platform:"youtube"},{platform:"instagram"}]}});
 for(const platform of ["youtube","instagram"])await state.db.insert(schema.publications).values({projectId:project,platform,status:"published",package:bundle.plan.packages.find(item=>item.platform===platform)!,externalPostId:platform,externalUrl:`https://example.test/${platform}`});
 const master={pathname:`final/${project}/master.mp4`,projectId:project,channelId:channel,fileId,permissionId:"owner-drive",size:100,md5Checksum:checksum,contentType:"video/mp4"};
 const [row]=await state.db.insert(schema.jobs).values({projectId:project,type:"drive_archive",status:"completed",idempotencyKey:`archive:${project}`,input:{userId:"owner",sourceId:source,artifactId:video,pathname:master.pathname,channelId:channel,permissionId:"owner-drive",size:100,sourceMd5:checksum,retireAfterPublish:true},output:{master,websiteCopy:"retained"}}).returning();return row;
}
it("rejects a foreign project before any Drive operation",async()=>{await expect(prepareDriveUpload("owner",{...upload(),projectId:foreign})).rejects.toThrow("not found");expect(state.token).not.toHaveBeenCalled();expect(state.newId).not.toHaveBeenCalled();});
it("stores one verified master after duplicate completion callbacks and removes the session secret",async()=>{const input=upload(),started=await prepareDriveUpload("owner",input);state.file.appProperties.creatorcrewUpload=input.requestId;await completeDriveUpload("owner",started.jobId);await completeDriveUpload("owner",started.jobId);const saved=await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.projectId,project));expect(saved.filter(item=>item.kind==="final_video")).toHaveLength(2);const [job]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.id,started.jobId));expect(job.status).toBe("completed");expect(JSON.stringify(job.input)).not.toContain("sealedSession");expect(state.newId).toHaveBeenCalledTimes(1);expect(state.start).toHaveBeenCalledTimes(1);expect(state.external).not.toHaveBeenCalled();});
it("preserves a completed upload unapproved when the source changes before callback",async()=>{const input=upload(),started=await prepareDriveUpload("owner",input);state.file.appProperties.creatorcrewUpload=input.requestId;await state.db.insert(schema.artifacts).values({projectId:project,kind:"direct_upload_brief",revision:2,approved:true,payload:{title:"Changed source",description:"A materially changed factual source for the next video",language:"English"}});const result=await completeDriveUpload("owner",started.jobId);expect(result.approved).toBe(false);expect(state.del).not.toHaveBeenCalled();});
it("rejects a partial or foreign file without attaching or deleting anything",async()=>{const input=upload(),started=await prepareDriveUpload("owner",input);state.file.size="99";await expect(completeDriveUpload("owner",started.jobId)).rejects.toThrow("complete matching");expect((await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.projectId,project))).filter(item=>item.kind==="final_video")).toHaveLength(1);expect(state.del).not.toHaveBeenCalled();});
it("keeps the duplicate while an intended destination is uncertain",async()=>{const row=await archiveJob();await state.db.update(schema.publications).set({status:"needs_review"}).where(eq(schema.publications.platform,"instagram"));const result=await retireArchivedWebsiteCopy(row.id);expect(result.message).toContain("retained");expect(state.del).not.toHaveBeenCalled();});
it("retires only a matching duplicate and retains the approved artifacts, posts and Drive binding",async()=>{const row=await archiveJob(),result=await retireArchivedWebsiteCopy(row.id);expect(result.ok).toBe(true);expect(state.del).toHaveBeenCalledExactlyOnceWith(`final/${project}/master.mp4`);expect(await driveMasterForPath(`final/${project}/master.mp4`)).toMatchObject({fileId,md5Checksum:checksum});expect(await state.db.select().from(schema.publications).where(eq(schema.publications.projectId,project))).toHaveLength(2);expect(await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.projectId,project))).toHaveLength(3);});
it("does not delete after the Drive master changes",async()=>{const row=await archiveJob();state.file.md5Checksum="b".repeat(32);await expect(retireArchivedWebsiteCopy(row.id)).rejects.toThrow("changed");expect(state.del).not.toHaveBeenCalled();});
it("records an uncertain deletion durably for review",async()=>{const row=await archiveJob();state.del.mockRejectedValueOnce(new Error("confirmation interrupted"));const result=await retireArchivedWebsiteCopy(row.id);expect(result.ok).toBe(false);const [saved]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.id,row.id));expect(saved.status).toBe("needs_review");expect(saved.output?.websiteCopy).toBe("needs_review");expect(await driveMasterForPath(`final/${project}/master.mp4`)).toMatchObject({fileId});});
it("enforces the global transfer cap atomically instead of falling back to paid usage",async()=>{const outcomes=await Promise.allSettled([reserveDriveEgress(3*1024**3),reserveDriveEgress(3*1024**3)]);expect(outcomes.filter(item=>item.status==="fulfilled")).toHaveLength(1);expect(outcomes.filter(item=>item.status==="rejected")).toHaveLength(1);});

async function archiveFixture(offset=0,changed=false){
 const content=Buffer.from(Array.from({length:100},(_,index)=>index));
 const digest=createHash("md5").update(content).digest("hex");
 state.getBlob.mockImplementation(async()=>({statusCode:200,blob:{size:content.length,contentType:"video/mp4"},stream:new ReadableStream<Uint8Array>({start(controller){controller.enqueue(content.subarray(0,30));controller.enqueue(content.subarray(30,70));controller.enqueue(content.subarray(70));controller.close();}})}));
 state.offset.mockResolvedValue({complete:false,offset});
 let sent=Buffer.alloc(0);
 state.external.mockImplementation(async(_url:unknown,options:any)=>{const chunks:Uint8Array[]=[];for await(const part of options.body)chunks.push(part);sent=Buffer.concat(chunks);return new Response("{}",{status:200});});
 state.getFile.mockImplementation(async()=>({...state.file,md5Checksum:changed?"b".repeat(32):digest,appProperties:{...state.file.appProperties,creatorcrewUpload:state.start.mock.calls.at(-1)![2].requestId}}));
 return{content,get sent(){return sent;}};
}
it("streams and checksum-verifies a legacy master once, preserving all project data",async()=>{
 const fixture=await archiveFixture();const first=await archiveWebsiteMaster("owner",{projectId:project,artifactId:video,retireAfterPublish:false});
 expect(first.ok).toBe(true);expect(fixture.sent).toEqual(fixture.content);expect(await driveMasterForPath(`final/${project}/master.mp4`)).toMatchObject({fileId,size:100});
 const again=await archiveWebsiteMaster("owner",{projectId:project,artifactId:video,retireAfterPublish:false});expect(again.ok).toBe(true);expect(state.start).toHaveBeenCalledTimes(1);expect(state.getBlob).toHaveBeenCalledTimes(1);expect(state.del).not.toHaveBeenCalled();
});
it("resumes only the missing suffix while hashing the complete original master",async()=>{
 const fixture=await archiveFixture(40);await archiveWebsiteMaster("owner",{projectId:project,artifactId:video,retireAfterPublish:false});expect(fixture.sent).toEqual(fixture.content.subarray(40));expect(state.external.mock.calls[0][1].headers["Content-Range"]).toBe("bytes 40-99/100");expect(await driveMasterForPath(`final/${project}/master.mp4`)).toMatchObject({md5Checksum:createHash("md5").update(fixture.content).digest("hex")});expect(state.del).not.toHaveBeenCalled();
});
it("never retires or attaches a migrated file with a mismatched checksum",async()=>{
 await archiveFixture(0,true);await expect(archiveWebsiteMaster("owner",{projectId:project,artifactId:video,retireAfterPublish:true})).rejects.toThrow("checksums");expect(await driveMasterForPath(`final/${project}/master.mp4`)).toBeNull();expect(state.del).not.toHaveBeenCalled();const rows=await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"drive_archive"));expect(rows[0].status).toBe("needs_review");
});
