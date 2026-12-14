import {describe,it,expect} from "vitest";
import {initialPublishingStep,canOpenPublishingStep} from "@/domain/publishing-journey";

describe("guided publishing",()=>{
 it.each([
  [false,false,false,"copy"],
  [true,false,false,"story"],
  [true,true,false,"publish"],
  [false,false,true,"publish"],
 ] as const)("resumes reviewed=%s approved=%s started=%s at %s",(reviewed,releaseReady,deliveryStarted,expected)=>{
  expect(initialPublishingStep({reviewed,releaseReady,deliveryStarted})).toBe(expected);
 });
 it("prevents skipping copy approval and exact release review",()=>{
  const state={reviewed:false,releaseReady:false,deliveryStarted:false,dirty:false};
  expect(canOpenPublishingStep("copy",state)).toBe(true);
  expect(canOpenPublishingStep("story",state)).toBe(false);
  expect(canOpenPublishingStep("publish",state)).toBe(false);
  expect(canOpenPublishingStep("story",{...state,reviewed:true})).toBe(true);
  expect(canOpenPublishingStep("publish",{...state,reviewed:true})).toBe(false);
  expect(canOpenPublishingStep("publish",{...state,reviewed:true,releaseReady:true})).toBe(true);
 });
 it.each(["copy","story","publish"] as const)("keeps unsaved edits from being lost on navigation to %s",step=>{
  expect(canOpenPublishingStep(step,{reviewed:true,releaseReady:true,deliveryStarted:false,dirty:true})).toBe(false);
 });
 it("keeps delivery history accessible after an interrupted review",()=>{
  expect(canOpenPublishingStep("publish",{reviewed:false,releaseReady:false,deliveryStarted:true,dirty:false})).toBe(true);
 });
});
