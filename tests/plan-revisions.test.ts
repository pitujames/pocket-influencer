import {beforeEach,describe,expect,it,vi} from "vitest";
import {PgDialect} from "drizzle-orm/pg-core";
import {testPlan} from "./fixtures/crew-plan";
const state=vi.hoisted(()=>({canClaim:true,writes:[] as any[],filter:undefined as any}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({db:{transaction:async(fn:any)=>fn({
  update:()=>({set:(data:any)=>({where:(filter:any)=>{
    state.writes.push(data);
    if(data.stage){state.filter=filter;return {returning:async()=>state.canClaim?[{id:"project"}]:[]};}
    return Promise.resolve();
  }})}),
  select:(fields:any)=>{const q:any={from:()=>q,where:(filter:any)=>{state.filter=filter;return q;},orderBy:()=>q,limit:async()=>[{revision:4}],for:async()=>[{revision:state.canClaim?7:8}],then:(resolve:any)=>Promise.resolve(fields?.status?[]:[{revision:4}]).then(resolve)};return q;},
  insert:()=>({values:async(data:any)=>{state.writes.push(data);}}),
})}}));
import {savePlanRevision} from "@/data/plan-revisions";
beforeEach(()=>{state.canClaim=true;state.writes=[];});
const input={projectId:"project",expectedRevision:7,artifactId:"new-artifact",plan:testPlan,nextAction:"Review the new draft"};
describe("Plan revision concurrency",()=>{
  it("does not invalidate or insert artifacts after a stale revision claim",async()=>{
    state.canClaim=false;expect(await savePlanRevision(input)).toMatchObject({ok:false});
    expect(state.writes).toHaveLength(0);
    const query=new PgDialect().sqlToQuery(state.filter);
    expect(query.sql).toContain('"projects"."id"');expect(query.params).toContain("project");
  });
  it("clears prior approvals and creates a distinct unapproved revision",async()=>{
    expect(await savePlanRevision(input)).toEqual({ok:true,artifactId:"new-artifact"});
    expect(state.writes[1]).toEqual({approved:false});
    expect(state.writes[2]).toMatchObject({revision:5,approved:false,kind:"master_plan",id:"new-artifact"});
  });
});
