import {describe,expect,it} from "vitest";
import {matchesDNARevision} from "@/domain/dna-revision";

describe("research belongs to the DNA it actually used",()=>{
  const current=new Date("2026-10-14T10:00:00.000Z");
  it("accepts exactly the saved revision",()=>{
    expect(matchesDNARevision({dnaUpdatedAt:current.toISOString(),generatedAt:"2026-10-14T10:02:00Z"},current)).toBe(true);
  });
  it("rejects a long-running request that finished after DNA changed",()=>{
    expect(matchesDNARevision({dnaUpdatedAt:"2026-10-14T09:00:00Z",generatedAt:"2026-10-14T10:02:00Z"},current)).toBe(false);
  });
  it("preserves legacy runs only when they are not older than the current DNA",()=>{
    expect(matchesDNARevision({generatedAt:"2026-10-14T09:59:00Z"},current)).toBe(false);
    expect(matchesDNARevision({generatedAt:"2026-10-14T10:01:00Z"},current)).toBe(true);
  });
  it("fails closed for malformed revision dates",()=>{
    expect(matchesDNARevision({dnaUpdatedAt:"bad",generatedAt:"2026-10-14T10:02:00Z"},current)).toBe(false);
    expect(matchesDNARevision({generatedAt:"bad"},current)).toBe(false);
  });
});
