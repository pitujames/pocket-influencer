import {describe,it,expect} from "vitest";
import {excludeAutoReply,parseReplyChecks} from "@/domain/reply-status";
const now=Date.parse("2026-10-20T07:34:25Z");
const comment={body:"👏",authorName:"viewer",authorId:"viewer-id",postedAt:new Date(now+1000)};
describe("automatic reply exclusions and evidence",()=>{
 it.each(["youtube","facebook"])("identifies own %s comments by account ID",platform=>{
  expect(excludeAutoReply({...comment,authorId:"owner"},{platform,ownId:"owner",enabledAt:now})).toBe("own-account comment");
  expect(excludeAutoReply(comment,{platform,ownId:"owner",enabledAt:now})).toBeNull();
 });
 it.each(["instagram","threads"])("identifies own %s comments without inventing text",platform=>{
  expect(excludeAutoReply({...comment,authorName:"@TasteAndDare",body:""},{platform,ownName:"tasteanddare",enabledAt:now})).toBe("own-account comment");
  expect(excludeAutoReply(comment,{platform,ownName:"tasteanddare",enabledAt:now})).toBeNull();
 });
 it("holds unknown identity, undated, old and unreadable comments",()=>{
  const context={platform:"youtube",ownId:"owner",enabledAt:now};
  expect(excludeAutoReply({...comment,authorId:undefined},context)).toBe("identity unavailable");
  expect(excludeAutoReply({...comment,postedAt:undefined},context)).toBe("comment time unavailable");
  expect(excludeAutoReply({...comment,postedAt:new Date(now-1000)},context)).toBe("older than auto-reply opt-in");
  expect(excludeAutoReply({...comment,body:""},context)).toBe("comment text unavailable");
 });
 it("does not confuse a viewer with the same display name with the authenticated channel",()=>{
  expect(excludeAutoReply({...comment,authorName:"TASTE & DARE"},{platform:"youtube",ownId:"owner",enabledAt:now})).toBeNull();
 });
 it("accepts only bounded per-platform evidence, not arbitrary output objects",()=>{
  const check={message:"1 own-account comment; no reply sent",checkedAt:new Date(now).toISOString(),received:1,confirmed:0};
  expect(parseReplyChecks({youtube:check,instagram:{message:"bad"},unowned:check})).toEqual({youtube:check});
 });
});
