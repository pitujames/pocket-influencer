import {beforeEach,describe,expect,it,vi} from "vitest";
import {PgDialect} from "drizzle-orm/pg-core";
const state=vi.hoisted(()=>({user:{id:"owner"} as {id:string}|null,rows:[] as any[][],writes:[] as any[],filters:[] as any[],events:[] as string[],verify:vi.fn(),generate:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/assistant/state",()=>({subscriptionMode:vi.fn(async()=>false)}));
vi.mock("next/headers",()=>({headers:async()=>new Headers()}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/auth",()=>({auth:{api:{getSession:async()=>state.user?{user:state.user}:null}}}));
vi.mock("@/lib/crypto",()=>({decryptSecret:()=>"server-side-secret",encryptSecret:()=>"encrypted"}));
vi.mock("@/ai/model",()=>({createUserModel:vi.fn()}));
vi.mock("ai",()=>({generateText:state.generate}));
vi.mock("@/ai/providers",async original=>({...await original<typeof import("@/ai/providers")>(),verifyProviderKey:state.verify}));
vi.mock("@/db/client",()=>{
  const db={
    select:()=>({from:()=>({where:(filter:any)=>{state.filters.push(filter);return{limit:async()=>state.rows.shift()??[]};}})}),
    update:()=>({set:(value:any)=>({where:async(filter:any)=>{state.writes.push(value);state.filters.push(filter);state.events.push("write");}})}),
    execute:async()=>{state.events.push("lock");},
    transaction:async(fn:any):Promise<any>=>fn(db),
  };
  return{databaseConfigured:true,db};
});
import {useSavedBrainAction} from "@/app/actions/brain";
const saved={id:"connection",provider:"google",model:"gemini-test",status:"connected",encryptedKey:"cipher"};
beforeEach(()=>{state.user={id:"owner"};state.rows=[];state.writes=[];state.filters=[];state.events=[];vi.clearAllMocks();state.verify.mockResolvedValue({ok:true,model:"gemini-test"});});
describe("explicit saved AI activation",()=>{
  it("requires sign-in and never reads another user's saved key",async()=>{
    state.user=null;expect(await useSavedBrainAction({provider:"google"})).toMatchObject({ok:false});
    expect(state.filters).toHaveLength(0);expect(state.verify).not.toHaveBeenCalled();
  });
  it("switches a saved provider without inference or returning the secret",async()=>{
    state.rows=[[saved],[saved]];
    const result=await useSavedBrainAction({provider:"google"});
    expect(result).toEqual({ok:true});expect(JSON.stringify(result)).not.toContain("secret");
    expect(state.generate).not.toHaveBeenCalled();
    expect(state.events).toEqual(["lock","write","write"]);
    expect(state.writes).toEqual([{primary:false},expect.objectContaining({primary:true,model:"gemini-test"})]);
    const query=new PgDialect().sqlToQuery(state.filters[0]);
    expect(query.params).toContain("owner");expect(query.params).toContain("google");
  });
  it("keeps the active provider unchanged when the selected model fails validation",async()=>{
    state.rows=[[saved]];state.verify.mockResolvedValue({ok:false,error:"Model unavailable"});
    expect(await useSavedBrainAction({provider:"google",model:"unavailable"})).toEqual({ok:false,error:"Model unavailable"});
    expect(state.writes).toHaveLength(0);
  });
  it("does not activate a key replaced concurrently in another tab",async()=>{
    state.rows=[[saved],[{...saved,encryptedKey:"new-cipher"}]];
    expect(await useSavedBrainAction({provider:"google"})).toMatchObject({ok:false});expect(state.writes).toHaveLength(0);
  });
  it("cannot activate a provider that is not saved for the user",async()=>{
    expect(await useSavedBrainAction({provider:"google"})).toMatchObject({ok:false});
    expect(state.verify).not.toHaveBeenCalled();expect(state.writes).toHaveLength(0);
  });
});
