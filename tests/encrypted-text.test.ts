import {beforeAll,expect,it} from "vitest";
import {encodeStoredToken,decodeStoredToken} from "@/db/encrypted-text";
beforeAll(()=>{process.env.ENCRYPTION_KEY=Buffer.alloc(32,9).toString("base64")});
it("encrypts OAuth tokens transparently while reading legacy rows",()=>{
  const value="legacy-access-token";
  const encoded=encodeStoredToken(value);
  expect(encoded).toMatch(/^ccenc:v1:/);
  expect(encoded).not.toContain(value);
  expect(decodeStoredToken(encoded)).toBe(value);
  expect(decodeStoredToken(value)).toBe(value);
});
it("fails closed for corrupt encrypted tokens",()=>{
  expect(()=>decodeStoredToken("ccenc:v1:broken")).toThrow();
});
