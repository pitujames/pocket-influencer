import {beforeEach,describe,expect,it,vi} from "vitest";
import {PgDialect} from "drizzle-orm/pg-core";
import {testPlan} from "./fixtures/crew-plan";
const state=vi.hoisted(()=>({status:undefined as string|undefined,config:undefined as any}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({db:{
  insert:()=>({
    values:()=>({
      onConflictDoUpdate:(config:unknown)=>{
        state.config=config;
        return {returning:async()=>{
          if(!state.status||["draft","failed"].includes(state.status)){
            state.status="uploading";return[{id:"claim"}];
          }
          return[];
        }};
      },
    }),
  }),
  select:()=>({from:()=>({where:()=>({limit:async()=>state.status?[{status:state.status,url:"https://youtube.com/watch?v=test",scheduledFor:null}]:[]})})}),
}}));
import {claimPublication} from "@/integrations/publish-claim";
beforeEach(()=>{state.status=undefined;state.config=undefined;});
describe("publication ownership claim",()=>{
  it("allows only one concurrent attempt",async()=>{
    const results=await Promise.all([claimPublication("id","youtube",testPlan.packages[0]),claimPublication("id","youtube",testPlan.packages[0])]);
    expect(results.filter(r=>r.claimed)).toHaveLength(1);
    const query=new PgDialect().sqlToQuery(state.config.setWhere);
    expect(query.params).toEqual(["draft","failed"]);
    expect(query.sql).toContain('"publications"."status"');
  });
  it.each(["uploading","needs_review"])("never automatically retries %s",async status=>{
    state.status=status;
    expect(await claimPublication("id","youtube",testPlan.packages[0])).toMatchObject({claimed:false,done:false});
  });
  it.each(["published","scheduled","uploaded_private","uploaded_unlisted","processing"])("returns the existing %s result without publishing",async status=>{
    state.status=status;
    expect(await claimPublication("id","youtube",testPlan.packages[0])).toMatchObject({claimed:false,done:true});
  });
});
