import {it,expect} from "vitest";
import {uploadMatchesPlan,mediaMatchesPlan} from "@/domain/media-approval";
it("only accepts completion for the exact still-approved plan",()=>{
  expect(uploadMatchesPlan("v2",{id:"v2",approved:true})).toBe(true);
  expect(uploadMatchesPlan("v1",{id:"v2",approved:true})).toBe(false);
  expect(uploadMatchesPlan("v2",{id:"v2",approved:false})).toBe(false);
  expect(uploadMatchesPlan(undefined,{id:"v2",approved:true})).toBe(false);
});
it("does not publish an old video or cover merely because it was approved before",()=>{
  const old={approved:true,payload:{sourceArtifactId:"v1"}};
  expect(mediaMatchesPlan(old,{id:"v1",approved:true})).toBe(true);
  expect(mediaMatchesPlan(old,{id:"v2",approved:true})).toBe(false);
  expect(mediaMatchesPlan({...old,approved:false},{id:"v1",approved:true})).toBe(false);
  expect(mediaMatchesPlan({approved:true,payload:{}},{id:"v1",approved:true})).toBe(false);
});
