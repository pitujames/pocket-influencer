import {beforeEach,describe,expect,it,vi} from "vitest";

const state = vi.hoisted(() => ({
  reads: [] as any[][],
  writes: [] as any[],
  filters: [] as any[],
  selectFilters: [] as any[],
  leaseInput: null as any,
  released: true,
  remote: vi.fn(),
  post: vi.fn(),
  generate: vi.fn(),
  claim: vi.fn(),
  identity: vi.fn(),
  existingReply: vi.fn(async () => false),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/assistant/state", () => ({ subscriptionMode: vi.fn(async () => false) }));
vi.mock("@/data/generation-lease", () => ({ withGenerationLease: async (_input: unknown, work: () => Promise<unknown>) => work() }));
vi.mock("@/automation/releases", () => ({ processReleaseDelivery: vi.fn() }));
vi.mock("@/data/video-replies", () => ({ readVideoReplyContext: vi.fn().mockResolvedValue(null) }));
vi.mock("@/automation/reply-tests", () => ({ processReplyDeliveryTest: vi.fn() }));

vi.mock("@/db/client", () => {
  const db: any = {
    select: () => {
      const result = () => state.reads.shift() ?? [];
      const q: any = {
        from: () => q,
        innerJoin: () => q,
        where: (filter: any) => { state.selectFilters.push(filter); return q; },
        orderBy: () => q,
        limit: async () => result(),
        then: (resolve: any, reject: any) => Promise.resolve(result()).then(resolve, reject),
      };
      return q;
    },
    insert: () => ({
      values: (value: any) => {
        if (["automation_lease", "comment_lease"].includes(value.type)) state.leaseInput = value.input;
        const q: any = {
          onConflictDoUpdate: () => q,
          returning: async () => [{ id: "lease" }],
          then: (resolve: any) => Promise.resolve(undefined).then(resolve),
        };
        return q;
      },
    }),
    update: () => ({
      set: (value: any) => ({
        where: (filter: any) => {
          state.writes.push(value);
          state.filters.push(filter);
          const q: any = {
            returning: async () => state.released ? [{ id: "lease" }] : [],
            then: (resolve: any) => Promise.resolve(undefined).then(resolve),
          };
          return q;
        },
      }),
    }),
  };
  db.transaction = async (fn: any) => fn(db);
  return { db };
});

vi.mock("@/integrations/existing-reply", () => ({
  creatorReplyAlreadyExists: state.existingReply,
}));
vi.mock("ai", () => ({ generateObject: state.generate }));
vi.mock("@/ai/model", () => ({ createUserModel: () => ({}) }));
vi.mock("@/lib/crypto", () => ({ decryptSecret: () => "test-only" }));
vi.mock("@/integrations/engagement", () => ({
  CommentAccessError: class extends Error {},
  fetchRemoteComments: state.remote,
  postRemoteReply: state.post,
}));
vi.mock("@/integrations/google", () => ({
  googleConnection: async () => ({ accessToken: "test-only", scope: "youtube.force-ssl" }),
}));
vi.mock("@/integrations/oauth", () => ({ resolveIdentity: state.identity }));
vi.mock("@/integrations/publish-context", () => ({
  connectedPlatformToken: async () => ({ accessToken: "test-only", externalAccountId: "owner-account" }),
  loadOwnedPublishContext: vi.fn(),
  temporaryMediaUrl: vi.fn(),
}));
vi.mock("@/integrations/meta-publish", () => ({
  publishFacebook: vi.fn(),
  publishInstagram: vi.fn(),
  publishThreads: vi.fn(),
}));
vi.mock("@/integrations/reply-claim", () => ({ claimReply: state.claim }));

import { runCreatorAutomation } from "@/automation/runner";

const id = "5ab527ab-bdda-45c2-bdd5-90be45ccffcc";
const enabledAt = "2026-10-20T07:00:00Z";
const saved = { id, body: "Mast video!", replied: false, replyDraft: null, sentiment: null };

function prepare(platform: string, remoteComments: any[], savedOverrides: Record<string, any>[] = [], includeAI = false) {
  state.reads = [
    [], // primary lease check
    [{
      job: { id: "policy", input: { enabledAt, includeAI, includeSimpleThanks: true, rulesVersion: "v1" }, output: null },
      project: { id: "project-sushi", channelId: "channel-1", originalIdea: "₹220 Ki Sushi Khayi" },
      userId: "user-1",
      dna: { channelName: "TASTE & DARE", languages: ["Hinglish"], tone: "Friendly" },
    }],
    ...(includeAI ? [[{ provider: "google", encryptedKey: "test-only", model: "test-model" }]] : []),
    [], // sent in last 24h
    [{ id: "post-1", platform, externalPostId: "remote-post", externalUrl: null }],
    ...savedOverrides.map(override => [{ ...saved, ...override }]),
    [], // recent completed replies for duplicate suppression
    [{ status: "enabled", input: { enabledAt, includeAI, includeSimpleThanks: true, rulesVersion: "v1" } }],
  ];
  state.remote.mockResolvedValue(remoteComments);
  state.generate.mockResolvedValue({ object: { replies: [] } });
}

beforeEach(() => {
  state.reads = [];
  state.writes = [];
  state.filters = [];
  state.selectFilters = [];
  state.leaseInput = null;
  state.released = true;
  state.existingReply.mockResolvedValue(false);
  state.claim.mockResolvedValue("claimed-reply-job-id");
  state.post.mockResolvedValue({ id: "confirmed-reply-123" });
  state.identity.mockResolvedValue({ id: "owner-account", name: "TASTE & DARE" });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
    items: [{ id: "owner-account", snippet: { title: "TASTE & DARE" } }]
  }))));
  vi.clearAllMocks();
});

describe("Auto-replies safety invariants and healthy zero-send logic", () => {
  it("excludes creator's own comments and reports healthy zero-send without dispatching replies", async () => {
    const remote = [
      { id: "c1", body: "Check this out guys!", authorName: "TASTE & DARE", authorId: "owner-account", postedAt: new Date("2026-10-20T08:00:00Z") },
      { id: "c2", body: "Winner pays the bill!", authorName: "TASTE & DARE", authorId: "owner-account", postedAt: new Date("2026-10-20T08:05:00Z") },
    ];
    prepare("youtube", remote);

    await runCreatorAutomation();

    expect(state.post).not.toHaveBeenCalled();
    const reportedMessage = state.writes.find(w => w.output?.checks?.youtube?.message)?.output?.checks?.youtube?.message;
    expect(reportedMessage).toBeDefined();
    expect(reportedMessage).toContain("2 comment(s) received");
    expect(reportedMessage).toContain("2 own-account comment");
    expect(reportedMessage).toContain("0 eligible. No reply sent.");
  });

  it("excludes already-replied comments (both database flagged and platform detected)", async () => {
    const remote = [
      { id: "c-already-replied-db", body: "Good video!", authorName: "ViewerA", authorId: "viewerA", postedAt: new Date("2026-10-20T08:00:00Z") },
    ];
    prepare("instagram", remote, [{ replied: true }]);

    await runCreatorAutomation();

    expect(state.post).not.toHaveBeenCalled();
    const reportedMessage = state.writes.find(w => w.output?.checks?.instagram?.message)?.output?.checks?.instagram?.message;
    expect(reportedMessage).toContain("0 eligible. No reply sent.");
  });

  it("handles zero eligible comments as a healthy zero-send (e.g. real Sushi project 0033f82e-af7f-4019-b427-243481b7e982)", async () => {
    const remote = [
      { id: "c-unrelated", body: "Thane station se kitna dur padega auto se?", authorName: "Explorer", authorId: "viewer1", postedAt: new Date("2026-10-20T08:00:00Z") },
    ];
    prepare("youtube", remote, [{ sentiment: "risk", replyDraft: null, replied: false }]);

    await runCreatorAutomation();

    expect(state.post).not.toHaveBeenCalled();
    const reportedMessage = state.writes.find(w => w.output?.checks?.youtube?.message)?.output?.checks?.youtube?.message;
    expect(reportedMessage).toContain("0 eligible. No reply sent.");
  });

  it("fences duplicate worker claims: duplicate callbacks cannot double-send", async () => {
    const remote = [
      { id: "c-reaction", body: "😂😂😂", authorName: "Fan", authorId: "viewer-fan", postedAt: new Date("2026-10-20T08:00:00Z") },
    ];
    prepare("instagram", remote, [{ body: "😂😂😂", sentiment: null, replied: false }]);
    state.claim.mockResolvedValueOnce(null);

    await runCreatorAutomation();

    expect(state.post).not.toHaveBeenCalled();
    expect(state.claim).toHaveBeenCalledOnce();
  });

  it("holds uncertain deliveries for review when provider reply ID is missing or interrupted", async () => {
    const remote = [
      { id: "c-react-2", body: "😂😂😂", authorName: "Fan2", authorId: "viewer-fan2", postedAt: new Date("2026-10-20T08:00:00Z") },
    ];
    prepare("instagram", remote, [{ body: "😂😂😂", sentiment: null, replied: false }]);
    state.post.mockRejectedValueOnce(new Error("Network timeout after sending"));

    await runCreatorAutomation();

    const heldJob = state.writes.find(w => w.status === "needs_review" && w.error?.includes("Automatic reply confirmation interrupted"));
    expect(heldJob).toBeDefined();
    expect(heldJob?.error).toContain("Automatic reply confirmation interrupted. Check the original comment before retrying.");
    expect(state.writes.some(w => w.replied === true)).toBe(false);
  });
});
