import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import * as schema from "@/db/schema";
import {testDNA,testPlan} from "./fixtures/crew-plan";

const state=vi.hoisted(()=>({
  db:null as unknown as PgliteDatabase<typeof schema>,
  user:null as null|{id:string;email:string;name:string},
}));

vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({
  get db(){return state.db;},
  databaseConfigured:true
}));
vi.mock("@/lib/current-user",()=>({
  currentUser:async()=>state.user
}));

import {loadPlanWorkspace} from "@/data/plan";

let pg:PGlite;
const userA={id:"user-a-uuid",email:"usera@example.test",name:"User A"};
const userB={id:"user-b-uuid",email:"userb@example.test",name:"User B"};

let projectAWithPlan:string;
let projectAWithoutPlan:string;
let projectB:string;

beforeAll(async()=>{
  pg=new PGlite();
  for(const file of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"]){
    await pg.exec(await readFile(new URL(`../drizzle/${file}`,import.meta.url),"utf8"));
  }
  state.db=drizzle(pg,{schema});
},30_000);

beforeEach(async()=>{
  await pg.exec('TRUNCATE "user" CASCADE');
  state.user=userA;

  // Insert User A and User B
  await state.db.insert(schema.users).values([userA,userB]);

  // Insert channels for both users
  const [channelA]=await state.db.insert(schema.channels).values({
    userId:userA.id,
    name:"Taste & Dare Channel",
    dna:testDNA
  }).returning();

  const [channelB]=await state.db.insert(schema.channels).values({
    userId:userB.id,
    name:"User B Channel",
    dna:testDNA
  }).returning();

  // Insert projects
  const [projA1]=await state.db.insert(schema.projects).values({
    channelId:channelA.id,
    title:"User A Plan Project",
    originalIdea:"Food challenge idea",
    stage:"plan",
    nextAction:"Review plan"
  }).returning();
  projectAWithPlan=projA1.id;

  const [projA2]=await state.db.insert(schema.projects).values({
    channelId:channelA.id,
    title:"User A Empty Project",
    originalIdea:"No plan yet",
    stage:"idea",
    nextAction:"Draft plan"
  }).returning();
  projectAWithoutPlan=projA2.id;

  const [projB1]=await state.db.insert(schema.projects).values({
    channelId:channelB.id,
    title:"User B Private Project",
    originalIdea:"Secret project",
    stage:"plan",
    nextAction:"Review plan"
  }).returning();
  projectB=projB1.id;

  // Insert master plan artifact for User A's project
  await state.db.insert(schema.artifacts).values({
    projectId:projectAWithPlan,
    kind:"master_plan",
    revision:1,
    approved:true,
    payload:testPlan
  });
});

afterAll(async()=>{
  await pg.close();
});

describe("loadPlanWorkspace ownership & access boundaries (PGlite Integration)",()=>{
  it("rejects signed-out access completely and returns null",async()=>{
    state.user=null;
    const result=await loadPlanWorkspace(projectAWithPlan);
    expect(result).toBeNull();
  });

  it("allows User A to load User A's owned project with plan",async()=>{
    state.user=userA;
    const result=await loadPlanWorkspace(projectAWithPlan);
    expect(result).not.toBeNull();
    expect(result?.project.id).toBe(projectAWithPlan);
    expect(result?.project.title).toBe("User A Plan Project");
    expect(result?.plan?.selectedHook).toBe(testPlan.selectedHook);
    expect(result?.approved).toBe(true);
  });

  it("strictly prevents User B from accessing User A's project (zero data leakage)",async()=>{
    state.user=userB;
    const result=await loadPlanWorkspace(projectAWithPlan);
    // User B must get null — no title, no plan, no existence leaked
    expect(result).toBeNull();
  });

  it("strictly prevents User A from accessing User B's project",async()=>{
    state.user=userA;
    const result=await loadPlanWorkspace(projectB);
    expect(result).toBeNull();
  });

  it("returns null for invalid project identifiers without executing malformed queries",async()=>{
    state.user=userA;
    expect(await loadPlanWorkspace(undefined)).toBeNull();
    expect(await loadPlanWorkspace("")).toBeNull();
    expect(await loadPlanWorkspace("not-a-uuid-string")).toBeNull();
    expect(await loadPlanWorkspace("../directory-traversal")).toBeNull();
    expect(await loadPlanWorkspace("' OR 1=1 --")).toBeNull();
  });

  it("returns null for non-existent UUID project identifiers",async()=>{
    state.user=userA;
    const result=await loadPlanWorkspace("00000000-0000-4000-8000-000000000000");
    expect(result).toBeNull();
  });

  it("loads owned project with plan=null when project has no saved plan artifact",async()=>{
    state.user=userA;
    const result=await loadPlanWorkspace(projectAWithoutPlan);
    expect(result).not.toBeNull();
    expect(result?.project.id).toBe(projectAWithoutPlan);
    expect(result?.plan).toBeNull();
    expect(result?.creator).toBeNull();
    expect(result?.approved).toBe(false);
  });
});
