import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
vi.mock("@/integrations/publish-context",()=>({providerJson:async(response:Response)=>{const body=await response.json();if(!response.ok)throw new Error("Provider rejected request");return body;}}));
import {fetchRemoteComments,fetchRemoteMetrics,postRemoteReply,CommentAccessError} from "@/integrations/engagement";
const json=(data:unknown)=>new Response(JSON.stringify(data),{headers:{"content-type":"application/json"}});
afterEach(()=>vi.unstubAllGlobals());
describe("official comment adapters",()=>{
 it("does not label an inaccessible Instagram comment as no comments",async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(json({data:[]})).mockResolvedValueOnce(json({comments_count:1}));vi.stubGlobal("fetch",fetch);
  await expect(fetchRemoteComments("instagram","media","test-only")).rejects.toThrow(CommentAccessError);
  expect(String(fetch.mock.calls[1][0])).toContain("comments_count");
 });
 it("accepts an actually empty Instagram discussion",async()=>{
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(json({data:[]})).mockResolvedValueOnce(json({comments_count:0})));
  expect(await fetchRemoteComments("instagram","media","test-only")).toEqual([]);
 });
 it("does not discard emoji-only Instagram appreciation",async()=>{
  const fetch=vi.fn().mockResolvedValue(json({data:[{id:"c",text:"👏",username:"viewer",timestamp:"2026-10-20T08:00:00Z"}]}));vi.stubGlobal("fetch",fetch);
  expect(await fetchRemoteComments("instagram","media","test-only")).toMatchObject([{id:"c",body:"👏",authorName:"viewer"}]);expect(fetch).toHaveBeenCalledTimes(1);
 });
 it("reads current Instagram author identity from 'from' when top-level username is omitted",async()=>{
  const fetch=vi.fn().mockResolvedValue(json({data:[{id:"c",text:"🔥",from:{id:"viewer-id",username:"real_viewer"},timestamp:"2026-10-20T08:00:00Z"}]}));vi.stubGlobal("fetch",fetch);
  expect(await fetchRemoteComments("instagram","media","test-only")).toMatchObject([{id:"c",body:"🔥",authorId:"viewer-id",authorName:"real_viewer"}]);
  expect(new URL(String(fetch.mock.calls[0][0])).searchParams.get("fields")).toContain("from");
 });
 it("preserves identity for a Threads reply without text instead of pretending it does not exist",async()=>{
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(json({data:[{id:"c",username:"tasteanddare",timestamp:"2026-10-20T08:00:00Z"}]})));
  expect(await fetchRemoteComments("threads","media","test-only")).toMatchObject([{id:"c",body:"",authorName:"tasteanddare"}]);
 });
 it.each(["youtube","instagram","facebook"] as const)("uses %s's official reply endpoint and returns the provider ID",async platform=>{
  const fetch=vi.fn().mockResolvedValue(json({id:"confirmed-reply"}));vi.stubGlobal("fetch",fetch);
  expect(await postRemoteReply(platform,"parent","account","test-only","Shukriya!")).toMatchObject({id:"confirmed-reply"});
  expect(fetch).toHaveBeenCalledTimes(1);expect(fetch.mock.calls[0][1].method).toBe("POST");
 });
 it("publishes a Threads reply container once and returns its published ID",async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(json({id:"container"})).mockResolvedValueOnce(json({status:"FINISHED"})).mockResolvedValueOnce(json({id:"published-reply"}));vi.stubGlobal("fetch",fetch);
  expect(await postRemoteReply("threads","parent","account","test-only","Shukriya!")).toMatchObject({id:"published-reply"});
  expect(fetch).toHaveBeenCalledTimes(3);expect(fetch.mock.calls[0][1].body.get("reply_to_id")).toBe("parent");
  expect(fetch.mock.calls[2][1].body.get("creation_id")).toBe("container");
 });
 it("saves the Threads container receipt before publishing and never publishes an errored container",async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(json({id:"container"})).mockResolvedValueOnce(json({status:"ERROR"}));vi.stubGlobal("fetch",fetch);const receipt=vi.fn();
  await expect(postRemoteReply("threads","parent","account","test-only","Disclosed test",{onContainerCreated:receipt})).rejects.toThrow("needs review");
  expect(receipt).toHaveBeenCalledWith("container");expect(fetch).toHaveBeenCalledTimes(2);
 });
});
describe("truthful analytics availability",()=>{
 it("does not substitute zero for missing Threads sharing metrics",async()=>{
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(json({data:[{name:"views",values:[{value:12}]}]})));
  expect(await fetchRemoteMetrics("threads","post","test-only")).toMatchObject({views:12,shares:undefined});
 });
 it("distinguishes a disabled Analytics API from missing OAuth permission",async()=>{
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(json({items:[{statistics:{viewCount:"5"}}]})).mockResolvedValueOnce(new Response(JSON.stringify({error:{errors:[{reason:"accessNotConfigured"}]}}),{status:403})));
  expect(await fetchRemoteMetrics("youtube","video","test-only",{scope:"yt-analytics.readonly"})).toMatchObject({views:5,advancedAnalyticsStatus:"service_disabled"});
 });
 it("reports pending watch time when Analytics is accessible but has no rows",async()=>{
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(json({items:[{statistics:{viewCount:"5"}}]})).mockResolvedValueOnce(json({rows:[]})));
  expect(await fetchRemoteMetrics("youtube","video","test-only",{scope:"yt-analytics.readonly"})).toMatchObject({views:5,advancedAnalyticsStatus:"pending"});
 });
});
