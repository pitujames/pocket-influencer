import {beforeEach,describe,it,expect,vi} from "vitest";
import {PgDialect} from "drizzle-orm/pg-core";
const state=vi.hoisted(()=>({status:undefined as string|undefined,config:undefined as any}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({db:{insert:()=>({values:()=>({onConflictDoUpdate:(config:any)=>{
  state.config=config;return {returning:async()=>{
    if(!state.status||state.status==="failed"){state.status="sending";return[{id:"claim"}];}
    return[];
  }};
}})})}}));
import {claimReply} from "@/integrations/reply-claim";
beforeEach(()=>{state.status=undefined;});
describe("comment reply claim",()=>{
  it("allows one concurrent sender only",async()=>{
    const results=await Promise.all([claimReply("comment","user","project"),claimReply("comment","user","project")]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(new PgDialect().sqlToQuery(state.config.setWhere).params).toEqual(["failed"]);
  });
  it.each(["sending","needs_review","completed"])("does not retry a %s outcome",async status=>{
    state.status=status;expect(await claimReply("comment","user","project")).toBeNull();
  });
});
