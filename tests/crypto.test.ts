import { beforeAll,describe,expect,it } from "vitest";
beforeAll(()=>{process.env.ENCRYPTION_KEY=Buffer.alloc(32,7).toString("base64")});
describe("secret storage",()=>{it("encrypts without retaining plaintext",async()=>{const{encryptSecret,decryptSecret}=await import("@/lib/crypto");const secret="sk-private-example";const encrypted=encryptSecret(secret);expect(encrypted).not.toContain(secret);expect(decryptSecret(encrypted)).toBe(secret)})});
