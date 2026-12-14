import {it,expect} from "vitest";
import {hasFreshEvidence} from "@/domain/evidence-freshness";
it("requires every cited source to exist and remain unexpired",()=>{
 expect(hasFreshEvidence(["a"],[{id:"a",expiresAt:new Date(2000)}],1000)).toBe(true);
 expect(hasFreshEvidence(["a","b"],[{id:"a",expiresAt:new Date(2000)}],1000)).toBe(false);
 expect(hasFreshEvidence(["a"],[{id:"a",expiresAt:new Date(1000)}],1000)).toBe(false);
 expect(hasFreshEvidence(["a"],[{id:"a",expiresAt:null}],1000)).toBe(false);
 expect(hasFreshEvidence([],[],1000)).toBe(true);
});
