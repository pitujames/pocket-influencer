import { describe, it, expect } from "vitest";
import {
  isAudienceDemandComment,
  extractAudienceRequestIntent,
  mineAudienceIdeas,
} from "@/domain/comment-idea-miner";

describe("comment-idea-miner", () => {
  it("correctly identifies audience challenge and location demand comments", () => {
    expect(isAudienceDemandComment("Bhai agla challenge Nashik misal pe karo")).toBe(true);
    expect(isAudienceDemandComment("Bhai Pune aao spiciest momos khane")).toBe(true);
    expect(isAudienceDemandComment("₹500 budget me street food challenge try karo")).toBe(true);
    expect(isAudienceDemandComment("Part 2 kab aayega bhai?")).toBe(true);
    expect(isAudienceDemandComment("Great video brother nice editing")).toBe(false);
    expect(isAudienceDemandComment("lol")).toBe(false);
  });

  it("rejects negative comments and questions with skepticism", () => {
    expect(isAudienceDemandComment("Bhai aisa bekaar challenge mat karo dobara")).toBe(false);
    expect(isAudienceDemandComment("Don't make this kind of food challenge boring video")).toBe(false);
    expect(isAudienceDemandComment("Why is this food so spicy?")).toBe(false);
  });

  it("extracts correct intent category for comments", () => {
    expect(extractAudienceRequestIntent("Bhai part 2 banao jaldi!")).toBe("part_two");
    expect(extractAudienceRequestIntent("Spiciest mirchi challenge bina paani piye try karo!")).toBe("challenge");
    expect(extractAudienceRequestIntent("₹500 me challenge try karo?")).toBe("budget");
    expect(extractAudienceRequestIntent("Bhai please Pune aao next time")).toBe("location");
  });

  it("counts total matching requests independently of capped sample quotes", () => {
    // 8 comments asking for Pune challenge
    const comments = Array.from({ length: 8 }, (_, i) => ({
      id: `comm-${i}`,
      authorName: `Viewer${i}`,
      platform: "youtube",
      body: `Bhai agla video Pune aao misal challenge karo #${i}`,
    }));

    const mined = mineAudienceIdeas(comments);
    expect(mined.length).toBe(1);
    expect(mined[0].requestCount).toBe(8); // true total count
    expect(mined[0].sampleQuotes.length).toBeLessThanOrEqual(3); // capped preview quotes
    expect(mined[0].sourceCommentIds).toHaveLength(8);
  });

  it("mines structured audience ideas with composer parameters and provenance", () => {
    const comments = [
      { id: "c1", authorName: "Rohan", platform: "youtube", body: "Bhai agla video Pune aao spiciest misal challenge khane!" },
      { id: "c2", authorName: "Sameer", platform: "instagram", body: "₹200 budget me street food challenge karo Nashik me" },
      { id: "c3", authorName: "Amit", platform: "youtube", body: "Part 2 kab aayega cameraman ke sath?" },
    ];

    const mined = mineAudienceIdeas(comments);
    expect(mined.length).toBeGreaterThan(0);

    const sequelIdea = mined.find((m) => m.badge === "Part 2 Request");
    expect(sequelIdea).toBeDefined();
    expect(sequelIdea?.sampleQuotes[0].author).toBe("Amit");
    expect(sequelIdea?.sampleQuotes[0].platform).toBe("youtube");

    const budgetIdea = mined.find((m) => m.suggestedBudget === "₹200");
    expect(budgetIdea).toBeDefined();
    expect(budgetIdea?.title).toContain("₹200");
    expect(budgetIdea?.composerParams.idea).toContain("₹200");
  });

  it("returns completely empty array when input is empty or has zero demand signals", () => {
    expect(mineAudienceIdeas([])).toHaveLength(0);
    const irrelevantComments = [
      { authorName: "Fan1", body: "Loved the background music!" },
      { authorName: "Fan2", body: "Nice shirt bro" },
    ];
    expect(mineAudienceIdeas(irrelevantComments)).toHaveLength(0);
  });
});
