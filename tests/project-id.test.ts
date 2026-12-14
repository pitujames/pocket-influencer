import {expect,it} from "vitest";
import {isProjectId} from "@/domain/project-id";
it("accepts real project UUIDs and rejects malformed route values",()=>{
  expect(isProjectId(crypto.randomUUID())).toBe(true);
  for(const value of [undefined,null,"",["x"],"not-a-project","' OR 1=1"]){expect(isProjectId(value)).toBe(false);}
});
