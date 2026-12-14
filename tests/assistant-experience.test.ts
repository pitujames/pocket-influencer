import {describe,it,expect} from "vitest";
import {ASSISTANT_TASKS,assistantTaskPrompt,connectionState} from "@/assistant/experience";
const now=Date.parse("2026-10-26T10:00:00Z");
const connection={id:"connection-1",label:"My assistant",channelId:"channel-1",createdAt:"2026-10-26T09:00:00Z",expiresAt:"2026-11-02T09:00:00Z",revoked:false};
describe("personal assistant handoff contract",()=>{
  it("distinguishes a channel permission from expired and revoked permissions",()=>{
    expect(connectionState(connection,now)).toBe("authorized");
    expect(connectionState({...connection,expiresAt:new Date(now).toISOString()},now)).toBe("expired");
    expect(connectionState({...connection,expiresAt:"invalid"},now)).toBe("expired");
    expect(connectionState({...connection,revoked:true},now)).toBe("revoked");
  });
  it.each(ASSISTANT_TASKS)("keeps $id in the selected channel without spending or delivery fallback",task=>{
    const prompt=assistantTaskPrompt(task.id,"Demo Channel",{id:"project-owned",title:"My video"},"channel-owned");
    expect(prompt).toContain("creatorcrew_status");
    expect(prompt).toContain("channelId: channel-owned");
    expect(prompt).toContain("STOP");
    expect(prompt).toContain("do not read another channel or save anything");
    expect(prompt).toContain("no API fallback, paid research, extra credits or other accounts");
    expect(prompt).toContain("Never publish");
    expect(prompt).not.toContain("cc_assistant_");
  });
  it("does not save ideas before the creator chooses",()=>{
    expect(assistantTaskPrompt("ideas","Demo")).toContain("Do not save anything yet");
  });
  it("makes DNA, platform readiness and honest timing explicit for every specialist handoff",()=>{
    const prompt=assistantTaskPrompt("ideas","Demo");
    for(const phrase of ["channel.dna","channelInsights","YouTube, Instagram, Facebook and Threads","missing permissions","timing.status is experiment","No audience-online heatmap","dnaResearch","Titles/public counts"])expect(prompt.toLowerCase()).toContain(phrase.toLowerCase());
  });
  it("requests complete private unapproved plans with revision and idempotency, not a JSON paste",()=>{
    const prompt=assistantTaskPrompt("plan","Demo",{id:"owned",title:"Real idea"});
    expect(prompt).toContain("UNAPPROVED");
    expect(prompt).toContain("current revision and DNA timestamp");
    expect(prompt).toContain("reusing its request ID");
    expect(prompt).toContain("do not ask me to paste JSON or write a plan file");
    expect(prompt).toContain("Do not claim success before the tool confirms it");
  });
  it("preserves snapshot, missing-metric and no-causation boundaries",()=>{
    expect(assistantTaskPrompt("engage","Demo")).toContain("already saved comments");
    const learning=assistantTaskPrompt("learn","Demo");
    expect(learning).toContain("missing data is not zero");
    expect(learning).toContain("capture time");
    expect(learning).toContain("without evidence");
  });
});
