import { describe, expect, it } from "vitest";
import type { MasterPlan } from "@/domain/contracts";
import { inspectGrowthLayerQuality, inspectPackagingQuality, inspectPlanQuality } from "@/domain/plan-quality";
import { CONTENT_PLATFORMS } from "@/domain/platforms";

function plan(): MasterPlan {
  return {
    promise: "₹200 biryani challenge with a real garlic-bite penalty",
    language: "Hinglish",
    hookOptions: ["₹200 ka bill kaun bharega?", "Ek bite, poora bill", "Lahsun mila toh game over"],
    selectedHook: "₹200 ka bill kaun bharega?",
    titleOptions: ["₹200 Biryani Challenge: Lahsun Mila Toh Bill Tumhara!", "Ek Lahsun, ₹200 Ka Bill", "Unlimited Biryani Bill Challenge"],
    selectedTitle: "₹200 Biryani Challenge: Lahsun Mila Toh Bill Tumhara!",
    script: [
      { time: "0-2s", dialogue: "₹200 ka bill kaun bharega?", visual: "Show bill" },
      { time: "2-6s", dialogue: "Ek bite mein lahsun chhupa hai.", visual: "Reveal plate" },
      { time: "6-15s", dialogue: "Aap batao pehle kaun haarega?", visual: "Both choose" },
      { time: "15-30s", dialogue: "Usko lahsun mila—bill bhi uska.", visual: "Payoff" },
    ],
    shoot: Array.from({ length: 4 }, (_, index) => ({ order: index + 1, shot: `Shot ${index + 1}`, camera: "Phone wide", audio: "Lavalier", purpose: "Story proof" })),
    edit: { pacing: "Fast", subtitles: "Hinglish", music: "Playful", sfx: ["ding"] },
    packages: CONTENT_PLATFORMS.map((platform, index) => ({ platform, title: `${platform} garlic bill challenge ${index}`, hook: "Ek bite, poora bill", caption: `${platform} native caption ${index} with context`, keywords: ["biryani"], hashtags: ["foodchallenge"], cta: `${platform} audience: who pays?`, sourceArtifactId: "artifact" })),
    evidenceIds: [],
  };
}

describe("plan quality", () => {
  it("accepts a coordinated platform-native plan", () => expect(inspectPlanQuality(plan())).toEqual([]));
  it("rejects generic and copied platform output", () => {
    const value = plan();
    value.selectedTitle = "The local food trick that changed how I do it";
    value.titleOptions[0] = value.selectedTitle;
    value.packages = value.packages.map(item => ({ ...item, title: "Same generic title", caption: "Same caption" }));
    expect(inspectPlanQuality(value).join(" ")).toMatch(/generic|copied|native/i);
  });
  it("requires an evidence-labelled timing, brand and engagement handoff", () => {
    const value = plan();
    value.timing = { trendStatus: "unknown", trendReason: "No source proves momentum, so this is an audience-window estimate.", confidence: "low", basis: "audience_estimate", basisLabel: "Estimated from audience region and content format", shootBy: "2026-09-16T08:00:00.000Z", publishBy: "2026-09-18T14:00:00.000Z", recommendedPublishAt: "2026-09-17T14:00:00.000Z", timezone: "Asia/Kolkata", platformSlots: CONTENT_PLATFORMS.map(platform => ({ platform, day: "Thursday", time: "7:30 PM", reason: "Estimated local leisure window" })), dailyReminder: { time: "09:00", message: "Finish the next production step." } };
    value.seo = { searchIntent: "Find a funny local biryani challenge", primaryKeyword: "₹200 biryani challenge", keywordPlan: [{ keyword: "biryani challenge", role: "discovery", priority: "high" }, { keyword: "Mumbai food", role: "context", priority: "medium" }, { keyword: "The Food Show", role: "brand", priority: "medium" }, { keyword: "Bill Kaun Bharega", role: "series", priority: "medium" }], channelKeyword: "The Food Show", seriesName: "Bill Kaun Bharega", brandedHashtags: ["TheFoodShow", "BillKaunBharega"], usageRule: "Use the series tag naturally when the bill challenge is present." };
    value.engagement = { scriptLine: "Aap batao pehle kaun haarega?", scriptPlacement: "6-15s", intent: "Invite winner predictions", matchSignals: ["main", "dost", "lahsun"], replyGoal: "Continue the game with one follow-up question", sampleReply: "Tum kis par bet laga rahe ho?", dmGuidance: "Draft a reply only when the DM discusses this challenge.", mode: "draft_only" };
    expect(inspectGrowthLayerQuality(value, new Date("2026-09-19T00:00:00.000Z"))).toEqual([]);
  });
  it("accepts distinct high-CTR native packaging", () => {
    const value = plan();
    value.selectedTitle = "₹200 Biryani में Lahsun किसे मिला? पूरा Bill उसका! 🧄";
    value.titleOptions[0] = value.selectedTitle;
    value.packages = value.packages.map((item, index) => ({ ...item, title: `${item.platform} biryani bill challenge ${["🧄","😳","😂","👀","🔥","🤯"][index]}`, hook: `${item.platform} opening ${index}`, description: ["youtube","facebook","pinterest"].includes(item.platform) ? `Useful ${item.platform} description explaining the real garlic bite and bill challenge.` : undefined, keywords: ["biryani challenge", "food challenge", "bill challenge"], hashtags: ["foodchallenge", "BillKaunBharega"], cta: item.platform === "threads" ? "Tumhare hisaab se bill kaun bharega?" : item.cta }));
    expect(inspectPackagingQuality(value)).toEqual([]);
  });
});
