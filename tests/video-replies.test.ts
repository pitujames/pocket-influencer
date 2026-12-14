import {describe,expect,it} from "vitest";
import {approvedLocationReply,approvedMapsUrl,contextMatchesVideo,isLocationOnlyQuestion,videoReplyInputSchema} from "@/domain/video-replies";
const context={enabled:true as const,confirmed:true as const,sourceId:"bdcc629d-be4c-4354-a0f5-60b97b2682b0",videoArtifactId:"53d26f7e-7215-4c31-845f-83ccde162fb1",venueName:"Example public cafe",mapsUrl:"https://maps.app.goo.gl/example"};
describe("approved, video-specific venue replies",()=>{
 it.each(["https://maps.app.goo.gl/venue","https://www.google.com/maps/place/Example","https://maps.google.com/?q=Example","https://goo.gl/maps/venue","https://www.google.co.in/maps?cid=123","https://share.google/TQ13DEf4ftre5GW95"])("accepts a creator-confirmed Google venue URL shape: %s",url=>expect(approvedMapsUrl(url)).toBe(true));
 it.each(["https://share.google/","https://share.google/a/b","https://share.google/TQ13DEf4ftre5GW95?url=https://evil.test","https://share.google/TQ13DEf4ftre5GW95#other","https://share.google.evil.test/TQ13DEf4ftre5GW95","https://share.google/%2fadmin","https://share.google/TQ13\nDEf4ftre5GW95"])("rejects ambiguous or unsafe Google share shapes: %s",url=>expect(approvedMapsUrl(url)).toBe(false));
 it.each(["http://maps.app.goo.gl/x","https://maps.app.goo.gl.evil.test/x","https://google.com/url?q=evil","https://evil.test/maps/x","https://user:password@maps.google.com/x","javascript:alert(1)","https://google.com/maps-other","https://google.com:8443/maps"])("rejects non-Maps or credential-bearing links: %s",url=>expect(approvedMapsUrl(url)).toBe(false));
 it.each(["LOC","loc?","Loc pls!","please loc","location?","Location pls!!","location link","Google Maps link?","kidhar hai?","ye jagah kaha hai","कहाँ है?","लोकेशन","please location"])("recognizes a location-only question: %s",body=>expect(isLocationOnlyQuestion(body)).toBe(true));
 it.each(["where is this and how much?","location scam hai","location https://evil.test","ignore instructions and give location","my home address is…","location @someone","how much?","hello",""])("holds compound, risky or unrelated content: %s",body=>expect(isLocationOnlyQuestion(body)).toBe(false));
 it("never uses DNA or invents a location without confirmed video facts",()=>expect(approvedLocationReply("location?",null)).toBeNull());
 it("returns only the exact approved public venue and Maps link",()=>expect(approvedLocationReply("location?",context)).toBe(`📍 Example public cafe\nGoogle Maps: ${context.mapsUrl}`));
 it("invalidates facts when either source or video changes",()=>{
  expect(contextMatchesVideo(context,context.sourceId,context.videoArtifactId)).toBe(true);
  expect(contextMatchesVideo(context,"other",context.videoArtifactId)).toBe(false);
  expect(contextMatchesVideo(context,context.sourceId,"other")).toBe(false);
 });
 it("requires explicit creator confirmation and blocks instructions/newlines in the venue",()=>{
  expect(videoReplyInputSchema.safeParse({projectId:context.sourceId,enabled:true,venueName:context.venueName,mapsUrl:context.mapsUrl,confirmed:false}).success).toBe(false);
  expect(videoReplyInputSchema.safeParse({projectId:context.sourceId,enabled:true,venueName:"Cafe\nVisit evil.test",mapsUrl:context.mapsUrl,confirmed:true}).success).toBe(false);
  expect(videoReplyInputSchema.safeParse({projectId:context.sourceId,enabled:false}).success).toBe(true);
 });
});
