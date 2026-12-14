import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeHub } from "@/components/HomeHub";

describe("Creator Flow & Crew Assistance UI", () => {
  it("renders genuine readiness indicators, shoot sheet, and project links when plan and video exist", () => {
    const html = renderToStaticMarkup(
      createElement(HomeHub, {
        name: "Prathmesh",
        hasChannel: true,
        connections: 2,
        activeProject: {
          id: "proj-123",
          title: "TASTE & DARE #1: ₹500 Street Food Challenge",
          stage: "plan",
          nextAction: "Review 6-beat shoot sheet and record opening hook",
          direct: false,
          selectionType: "selected",
          hasPlan: true,
          planApproved: true,
          hasVideo: true,
          publishedCount: 1,
          scheduledCount: 0,
        },
      })
    );

    // Honest kicker and title
    expect(html).toContain("CREATOR WORKFLOW &amp; CREW ASSIST");
    expect(html).toContain("Tu vision de, video bana aur approve kar");

    // Active project banner with honest selection badge
    expect(html).toContain("SELECTED VIDEO");
    expect(html).toContain("TASTE &amp; DARE #1: ₹500 Street Food Challenge");
    expect(html).toContain("Review 6-beat shoot sheet and record opening hook");

    // Genuine readiness indicators
    expect(html).toContain("Plan: Approved");
    expect(html).toContain("Video: Ready");
    expect(html).toContain("Published");

    // Shoot sheet is offered when plan exists
    expect(html).toContain('href="/plan/call-sheet?project=proj-123"');
    expect(html).toContain("Shoot Sheet");

    // Multi-post and comments links with preserved project context
    expect(html).toContain('href="/publish?project=proj-123"');
    expect(html).toContain('href="/engage?project=proj-123"');

    // Creative steps carry project ID
    expect(html).toContain('href="/hooks?project=proj-123"');
    expect(html).toContain('href="/edit?project=proj-123"');

    // Published video routes to episode Learnings, not bare analytics
    expect(html).toContain('href="/learn?project=proj-123"');
    expect(html).toContain("Episode lessons feed next idea");

    // Crew assist labeling (honest, not blanket autopilot)
    expect(html).toContain("CREW ASSIST");
    expect(html).toContain("Prepared for Your Approval");

    // Preserves standard 5 workspaces
    expect(html).toContain('href="/workspace/connections"');
    expect(html).toContain('href="/workspace/ideas"');
    expect(html).toContain('href="/workspace/planning"');
    expect(html).toContain('href="/workspace/publishing"');
    expect(html).toContain('href="/workspace/growth"');
  });

  it("offers 'Build Plan' instead of Shoot Sheet when saved plan is absent", () => {
    const html = renderToStaticMarkup(
      createElement(HomeHub, {
        name: "Prathmesh",
        hasChannel: true,
        connections: 2,
        activeProject: {
          id: "proj-unplanned",
          title: "Testing direct edit title",
          stage: "idea",
          nextAction: "Shape opening hook and build first plan",
          direct: false,
          selectionType: "recent",
          hasPlan: false,
          planApproved: false,
          hasVideo: false,
          publishedCount: 0,
          scheduledCount: 0,
        },
      })
    );

    // Honestly labels recently updated video
    expect(html).toContain("RECENTLY UPDATED VIDEO");

    // Readiness indicators reflect absence
    expect(html).toContain("Plan: Not started");
    expect(html).toContain("Video: Needed");
    expect(html).toContain("Release: Pending");

    // Does NOT offer call-sheet directly when plan is absent
    expect(html).not.toContain('href="/plan/call-sheet?project=proj-unplanned"');
    expect(html).toContain('href="/plan?project=proj-unplanned"');
    expect(html).toContain("Build Plan");

    // Step 2 also routes to building plan
    expect(html).toContain("Build shooting plan first");

    // Unpublished video routes Step 6 to /comments setup and Step 7 to /analytics
    expect(html).toContain('href="/comments"');
    expect(html).toContain('href="/analytics"');
  });

  it("renders new video CTA when no active project exists", () => {
    const html = renderToStaticMarkup(
      createElement(HomeHub, {
        name: "Prathmesh",
        hasChannel: true,
        connections: 2,
        activeProject: null,
      })
    );

    expect(html).toContain("CREATOR WORKFLOW &amp; CREW ASSIST");
    expect(html).toContain('href="/ideas?new=1"');
    expect(html).toContain("Start new video");
    expect(html).toContain('href="/edit?mode=direct"');
  });
});
