import {expect,it} from "vitest";
import {googleLoginConfigured} from "@/lib/auth-config";

it("never offers a broken Google login with absent or placeholder credentials",()=>{
  expect(googleLoginConfigured({})).toBe(false);
  expect(googleLoginConfigured({GOOGLE_CLIENT_ID:"id"})).toBe(false);
  expect(googleLoginConfigured({GOOGLE_CLIENT_ID:"not-configured",GOOGLE_CLIENT_SECRET:"secret"})).toBe(false);
  expect(googleLoginConfigured({GOOGLE_CLIENT_ID:" ",GOOGLE_CLIENT_SECRET:"secret"})).toBe(false);
  expect(googleLoginConfigured({GOOGLE_CLIENT_ID:"id",GOOGLE_CLIENT_SECRET:"secret"})).toBe(true);
});
