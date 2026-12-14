import { describe,expect,it } from "vitest";
import { canEnterStage,stageProgress,STAGES } from "@/domain/workflow";
import { PLATFORMS } from "@/domain/platforms";
describe("clean product invariants",()=>{it("keeps one seven-stage journey",()=>{expect(STAGES).toEqual(["foundation","idea","plan","edit","publish","engage","learn"]);expect(stageProgress("publish")).toEqual({index:4,percent:67,next:"engage"})});it("does not skip locked work",()=>{expect(canEnterStage("idea","plan")).toBe(true);expect(canEnterStage("idea","publish")).toBe(false)});it("supports exactly the India product platforms",()=>{expect(PLATFORMS).toEqual(["youtube","instagram","facebook","threads","pinterest","snapchat","x"]);expect(PLATFORMS).not.toContain("tiktok")})});
