import {expect,it} from "vitest";
import {projectRoute} from "@/domain/project-route";
it("continues selected ideas at Plan",()=>expect(projectRoute({id:"test-id",stage:"idea"})).toBe("/plan?project=test-id"));
it("keeps existing project stages",()=>expect(projectRoute({id:"test-id",stage:"edit"})).toBe("/edit?project=test-id"));
