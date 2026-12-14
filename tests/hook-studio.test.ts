import {expect,it} from "vitest";
import {hookBundleSchema,hookPrompt,inspectHookBundle,hookPlanContext} from "@/domain/hook-studio";
import {hookFixtureInput as input,hookFixtureBundle as fixture} from "@/app/dev-preview/workspace-ui/hook-fixture";
it("keeps the first-frame direction, actual payoff and timed story in one valid brief",()=>{
  expect(hookBundleSchema.safeParse(fixture).success).toBe(true);expect(inspectHookBundle(fixture,input)).toEqual([]);
  const context=hookPlanContext(input,fixture,1);expect(context).toContain(fixture.hooks[1].spokenLine);expect(context).toContain(fixture.opening.phonePlacement);expect(context).toContain(fixture.payoffOwed);expect(context).toContain("Unknown results remain unknown");
});
it("rejects mismatched opening promises, timing gaps and a missing payoff",()=>{
  const value=structuredClone(fixture);value.beats[0].line="A different promise";value.beats[1].start=8;value.beats[3].purpose="tension";
  expect(inspectHookBundle(value,input).join(" ")).toMatch(/recommended hook exactly/);expect(inspectHookBundle(value,input).join(" ")).toMatch(/gaps or overlaps/);expect(inspectHookBundle(value,input).join(" ")).toMatch(/explicit payoff/);
});
it("rejects invented spoken prices, ratings and guaranteed reach",()=>{
  for(const line of ["Is dish ka price ₹99 hai!","Yeh taste 9/10 hai!","Guaranteed viral opening!"]){const value=structuredClone(fixture);value.hooks[1].spokenLine=line;expect(inspectHookBundle(value,input).length).toBeGreaterThan(0);}
});
it("normalizes supplied currency but does not accept a misleading numeric prefix",()=>{
 const value=structuredClone(fixture);value.hooks[1].spokenLine="Yeh dish ₹110 ki hai!";
 expect(inspectHookBundle(value,{...input,facts:"Actual dish price Rs. 110"})).toEqual([]);
 expect(inspectHookBundle(value,{...input,facts:"Actual dish price ₹1100"}).join(" ")).toContain("not supplied");
 value.hooks[1].spokenLine="Mera taste verdict 8.5 out of 10 hai!";
 expect(inspectHookBundle(value,{...input,facts:"Personal rating 8.5/10"})).toEqual([]);
});
it("directs the model to respect solo filming and channel facts without performance scores",()=>{
  const prompt=hookPrompt(input,{languages:["Hinglish"],audience:"Local food viewers"});expect(prompt).toContain("Hinglish");expect(prompt).toContain("solo_phone");expect(prompt).toContain("JSON SCHEMA");expect(prompt).toContain("No arbitrary viral scores");expect(prompt).toContain("never a moving third-person camera without a filmer");
});
