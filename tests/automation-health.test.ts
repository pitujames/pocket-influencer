import {describe,it,expect} from "vitest";
import {automationHealth,completedHeartbeat} from "@/domain/automation-health";
const now=Date.parse("2026-10-24T12:00:00Z");
const beat=(completedAt:string,status="connected")=>({status,updatedAt:new Date(now),output:{completedAt}});
describe("completed worker evidence",()=>{
 it("rejects receipts, old completions, future clocks and failed runs",()=>{
  expect(completedHeartbeat({status:"connected",updatedAt:new Date(now)},now)).toBe(false);
  for(const item of [beat("invalid"),beat("2026-10-24T11:44:59Z"),beat("2026-10-24T12:02:00Z"),beat("2026-10-24T11:59:59Z","error")])expect(completedHeartbeat(item,now)).toBe(false);
  expect(completedHeartbeat(beat("2026-10-24T11:59:59Z"),now)).toBe(true);
 });
 it("reports persistent failures independently of recent activity",()=>{
  expect(automationHealth({beat:beat("2026-10-24T11:59:59Z"),recent:[],unresolved:[{type:"post_reply",status:"needs_review",count:3}],paused:false,now})).toMatchObject({needsAttention:true,unresolvedCount:3,alerts:["DELIVERY_REVIEW_REQUIRED"]});
 });
 it("reports main-post failures even with a fresh worker and no failed delivery jobs",()=>{
  expect(automationHealth({beat:beat("2026-10-24T11:59:59Z"),recent:[],unresolved:[],unresolvedPublications:[{status:"uploading",count:1},{status:"failed",count:2}],paused:false,now})).toMatchObject({needsAttention:true,unresolvedCount:0,unresolvedPublicationCount:3,alerts:["POST_REVIEW_REQUIRED"]});
 });
});
