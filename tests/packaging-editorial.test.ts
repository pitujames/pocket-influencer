import { describe, expect, it } from "vitest";
import { packagingEditorialRules } from "../src/domain/packaging-editorial";

describe("shared packaging editorial contract", () => {
  it("requires DNA language and grounded mechanics", () => {
    expect(packagingEditorialRules).toContain("Channel DNA is authoritative");
    expect(packagingEditorialRules).toContain("Never invent token-colour rules");
    expect(packagingEditorialRules).toContain("not proof");
  });
  it("distinguishes six native angles without misleading discovery promises", () => {
    for (const platform of ["YouTube", "Instagram", "Facebook", "Threads", "Pinterest", "Snapchat"]) {
      expect(packagingEditorialRules).toContain(platform);
    }
    expect(packagingEditorialRules).toContain("never call it a guide");
    expect(packagingEditorialRules).toContain("six different angles");
  });
});
