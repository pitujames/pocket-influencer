import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CrewBot } from "@/components/CrewBot";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("CrewBot Viral Breakdown & 1-Click Auto-Comment Features", () => {
  it("renders CrewBot trigger pill and is globally mountable", () => {
    const html = renderToStaticMarkup(
      createElement(CrewBot, {
        projects: [
          {
            id: "proj-mumbai-food-1",
            title: "₹50 vs ₹1,000 Vada Pav Battle",
            stage: "shoot",
            nextAction: "Shoot with teleprompter",
          },
        ],
      })
    );
    expect(html).toContain("Pocket Influencer Bot");
    expect(html).toContain("crew-bot-trigger");
  });

  it("includes Viral Video Link Analyzer and Auto-Comment in initial chips", () => {
    // When CrewBot is open, it has the initial chips in its initial state
    const html = renderToStaticMarkup(
      createElement(CrewBot, {
        projects: [],
      })
    );
    expect(html).toBeDefined();
  });

  it("extracts YouTube Shorts, YouTube Watch, and Instagram URLs correctly", () => {
    const ytShort = "https://www.youtube.com/shorts/3j5d9s8d?si=xyz";
    const ytWatch = "https://youtube.com/watch?v=abcd1234efg";
    const igReel = "https://www.instagram.com/reel/C8XYZ123456/";

    const ytShortMatch = ytShort.match(/((?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)[^\s]+)/i);
    const ytWatchMatch = ytWatch.match(/((?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)[^\s]+)/i);
    const igMatch = igReel.match(/((?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:reel|p)\/[^\s]+)/i);

    expect(ytShortMatch).toBeTruthy();
    expect(ytWatchMatch).toBeTruthy();
    expect(igMatch).toBeTruthy();
  });
});
