import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import {handleOAuthUserInfo,linkOAuthAccount} from "better-auth/oauth2";
import * as schema from "@/db/schema";

// Exercise the installed SDK and the production auth options against an isolated
// database. No real Google account, tokens, environment file or network is used.
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>}));
vi.mock("@/db/client",()=>({get db(){return state.db;}}));
const external=vi.fn(()=>{throw new Error("Network is forbidden in OAuth preservation acceptance.");});
const basicScopes="openid email profile";
const youtubeScopes=["https://www.googleapis.com/auth/youtube.readonly","https://www.googleapis.com/auth/youtube.upload","https://www.googleapis.com/auth/youtube.force-ssl","https://www.googleapis.com/auth/yt-analytics.readonly"];
const broadScopes=`${basicScopes} ${youtubeScopes.join(" ")}`;
const expires=new Date("2030-01-01T00:00:00Z");
let pg:PGlite;
let auth:typeof import("@/auth").auth;
let endpoint:Parameters<typeof handleOAuthUserInfo>[0];
const profile={id:"synthetic-google-id",name:"Local creator",email:"creator@creatorcrew.test",emailVerified:true};
const incomingBasic=()=>({accountId:profile.id,providerId:"google",accessToken:"synthetic-profile-only-access",refreshToken:"synthetic-profile-only-refresh",scope:basicScopes,accessTokenExpiresAt:new Date("2031-01-01T00:00:00Z")});
const savedAccount=async()=>(await state.db.select().from(schema.accounts).where(eq(schema.accounts.id,"local-google-account")))[0];

beforeAll(async()=>{
  vi.stubEnv("ENCRYPTION_KEY",Buffer.alloc(32,21).toString("base64"));
  vi.stubEnv("BETTER_AUTH_URL","http://localhost:43119");
  vi.stubEnv("BETTER_AUTH_SECRET","synthetic-local-auth-preservation-secret-only-12345");
  vi.stubEnv("GOOGLE_CLIENT_ID","synthetic-google-client");
  vi.stubEnv("GOOGLE_CLIENT_SECRET","synthetic-google-secret");
  vi.stubGlobal("fetch",external);
  pg=new PGlite();
  for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"]){await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));}
  state.db=drizzle(pg,{schema});
  auth=(await import("@/auth")).auth;
  endpoint={context:await auth.$context,request:new Request("http://localhost:43119/api/auth/callback/google"),headers:new Headers()} as Parameters<typeof handleOAuthUserInfo>[0];
},30_000);
beforeEach(async()=>{
  await state.db.delete(schema.users);
  await state.db.insert(schema.users).values([{id:"local-owner",name:profile.name,email:profile.email,emailVerified:true},{id:"local-stranger",name:"Stranger",email:"stranger@creatorcrew.test",emailVerified:true}]);
  await state.db.insert(schema.accounts).values({id:"local-google-account",accountId:profile.id,providerId:"google",userId:"local-owner",accessToken:"synthetic-youtube-access",refreshToken:"synthetic-youtube-refresh",scope:broadScopes,accessTokenExpiresAt:expires});
});
afterAll(async()=>{await pg?.close();vi.unstubAllGlobals();vi.unstubAllEnvs();});

describe("Google login preserves explicit YouTube connection",()=>{
  it("requests identity-only sign-in without inheriting previously granted YouTube or Drive scopes",async()=>{
    const provider=(await auth.$context).socialProviders.find(item=>item.id==="google");
    expect(provider).toBeDefined();
    const url=new URL(String(await provider!.createAuthorizationURL({state:"synthetic-login-state",codeVerifier:"synthetic-pkce-verifier-for-local-url-test-only-123456",redirectURI:"http://localhost:43119/api/auth/callback/google"})));
    expect([null,"false"]).toContain(url.searchParams.get("include_granted_scopes"));
    expect(new Set(url.searchParams.get("scope")!.split(" "))).toEqual(new Set(["openid","email","profile"]));
    expect(url.searchParams.get("state")).toBe("synthetic-login-state");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).toBeTruthy();
    expect(external).not.toHaveBeenCalled();
  });
  it("keeps explicit YouTube reconnect scopes without pulling the separate Drive grant",async()=>{
    const provider=(await auth.$context).socialProviders.find(item=>item.id==="google")!;
    const url=new URL(String(await provider.createAuthorizationURL({state:"synthetic-reconnect-state",codeVerifier:"synthetic-pkce-verifier-for-local-url-test-only-123456",redirectURI:"http://localhost:43119/api/auth/callback/google",scopes:youtubeScopes})));
    expect([null,"false"]).toContain(url.searchParams.get("include_granted_scopes"));
    const scopes=new Set(url.searchParams.get("scope")!.split(" "));
    for(const scope of youtubeScopes)expect(scopes.has(scope)).toBe(true);
    expect(scopes.has("https://www.googleapis.com/auth/drive.file")).toBe(false);
    expect(external).not.toHaveBeenCalled();
  });
  it("creates a real returning session without replacing a broader connection with basic sign-in tokens",async()=>{
    const result=await handleOAuthUserInfo(endpoint,{userInfo:profile,account:incomingBasic()});
    expect(result.error).toBeNull();
    expect(result.data?.user.id).toBe("local-owner");
    expect(result.data?.session.userId).toBe("local-owner");
    expect(await savedAccount()).toMatchObject({accessToken:"synthetic-youtube-access",refreshToken:"synthetic-youtube-refresh",scope:broadScopes,accessTokenExpiresAt:expires});
    expect(external).not.toHaveBeenCalled();
  });
  it("still accepts an explicit same-owner reconnect and preserves it through the next basic sign-in",async()=>{
    const result=await linkOAuthAccount(endpoint,{link:{userId:"local-owner",email:profile.email},userInfo:profile,profile,account:{...incomingBasic(),accessToken:"synthetic-renewed-youtube-access",refreshToken:"synthetic-renewed-youtube-refresh",scope:broadScopes},scopes:broadScopes.split(" ")});
    expect(result).toEqual({linked:true});
    expect(await savedAccount()).toMatchObject({accessToken:"synthetic-renewed-youtube-access",refreshToken:"synthetic-renewed-youtube-refresh"});
    const signIn=await handleOAuthUserInfo(endpoint,{userInfo:profile,account:incomingBasic()});
    expect(signIn.error).toBeNull();
    const saved=await savedAccount();
    expect(saved).toMatchObject({accessToken:"synthetic-renewed-youtube-access",refreshToken:"synthetic-renewed-youtube-refresh"});
    expect(new Set(saved.scope!.split(/[ ,]+/))).toEqual(new Set(broadScopes.split(" ")));
    expect(external).not.toHaveBeenCalled();
  });
  it("rejects reconnecting an already-owned provider account to another user",async()=>{
    const stranger={...profile,email:"stranger@creatorcrew.test"};
    const result=await linkOAuthAccount(endpoint,{link:{userId:"local-stranger",email:stranger.email},userInfo:stranger,profile:stranger,account:incomingBasic(),scopes:basicScopes.split(" ")});
    expect(result).toMatchObject({linked:false,error:{code:"account_already_linked_to_different_user"}});
    expect(await savedAccount()).toMatchObject({userId:"local-owner",accessToken:"synthetic-youtube-access",refreshToken:"synthetic-youtube-refresh",scope:broadScopes});
    expect(external).not.toHaveBeenCalled();
  });
});
