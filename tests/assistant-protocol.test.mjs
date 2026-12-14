import { describe, it, expect, vi } from "vitest";
import { createHash } from "node:crypto";
import { assistantTools, assistantPlanSchema, contractFor, contractPageFor, CONTRACT_PAGE_MAX_BYTES } from "@/assistant/contracts";
import { PRIVATE_WRITE_FIELDS, PLAN_REQUIRED_FIELDS, privateWriteInputError } from "../assistant-client/write-preflight.mjs";
import { createBridge } from "../assistant-client/bridge.mjs";
import { testPlan } from "./fixtures/crew-plan";
import { CONTENT_PLATFORMS } from "@/domain/platforms";

const id = "00000000-0000-4000-a000-000000000001";
const time = "2027-01-01T10:00:00Z";
const text = "Specific truthful episode detail";
const config = { version: 1, baseUrl: "https://creatorcrew-studio.vercel.app", token: `cc_assistant_${id}.${"a".repeat(43)}`, expiresAt: "2099-01-01T00:00:00Z" };
const idea = () => ({ requestId: id, title: "Private original idea", idea: text, dnaUpdatedAt: time });
const reply = () => ({ commentId: id, expectedDraft: null, reply: "Shukriya dost!" });
function plan() {
  return { ...structuredClone(testPlan),
    audienceStrategy: { watch: { hookReason: text, progression: text, payoff: text }, save: { applicable: false, reason: text, usefulMoment: "" }, share: { recipient: "Foodie friend", reason: text, moment: text }, experiment: { change: text, measure: text } },
    timing: { trendStatus: "evergreen", trendReason: text, confidence: "low", basis: "audience_estimate", basisLabel: text, shootBy: time, publishBy: time, recommendedPublishAt: time, timezone: "Asia/Kolkata", platformSlots: CONTENT_PLATFORMS.map(platform => ({ platform, day: "Saturday", time: "15:30", reason: text })), dailyReminder: { time: "10:00", message: text } },
    seo: { searchIntent: text, primaryKeyword: "food game", keywordPlan: ["discovery", "context", "brand", "series"].map(role => ({ keyword: "food game", role, priority: "medium" })), channelKeyword: "Snack Match Demo", seriesName: "Naam Mat Bol", brandedHashtags: ["SnackMatchDemo"], usageRule: text },
    engagement: { scriptLine: text, scriptPlacement: "Before result", intent: text, matchSignals: ["dish", "naam", "recommend"], replyGoal: text, sampleReply: text, dmGuidance: text, mode: "draft_only" },
    crew: {
      strategy: { audiencePromise: text, whyWatch: text, growthFocus: text, thumbnail: { frame: text, text: "Bill?", curiosity: text }, experiment: { hypothesis: text, change: text, measure: text, comparison: text } },
      director: { beforeShoot: [text, text], beats: [0, 1, 2, 3].map(beat => ({ beat, action: text, camera: text, audio: text })), backup: text },
      editor: { beats: [0, 1, 2, 3].map(beat => ({ beat, keep: text, cut: text, sound: text, screenText: "", attentionRisk: text })), finalChecks: [text, text, text] },
      manager: { nextMove: text, checkpoints: ["creator", "director", "editor", "seo"].map(owner => ({ owner, action: text, doneWhen: text })), distribution: CONTENT_PLATFORMS.map(platform => ({ platform, format: "post", purpose: text, cut: text, when: text, timingBasis: "experiment" })), afterPublish: [text, text] }, learnedFrom: [],
    },
  };
}
const savedPlan = () => ({ requestId: id, projectId: id, expectedRevision: 1, dnaUpdatedAt: time, plan: plan() });
async function ready(options) {
  const handler = createBridge(options);
  await handler({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  await handler({ jsonrpc: "2.0", method: "notifications/initialized" });
  return handler;
}
const call = (name, args) => ({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });

describe("bounded exact read-only contract transport", () => {
  it.each(["plan", "foundation", "reply","research"])("reconstructs the unchanged %s schema with bounded stable pages", kind => {
    const pages = [];
    let cursor;
    do {
      const page = contractPageFor(kind, cursor);
      expect(Buffer.byteLength(JSON.stringify(page), "utf8")).toBeLessThanOrEqual(CONTRACT_PAGE_MAX_BYTES);
      expect(page).toMatchObject({ kind, version: 1, format: "paged", encoding: "json-fragments", page: pages.length });
      expect(page).toEqual(contractPageFor(kind, cursor));
      if (pages.length) expect(page.contractId).toBe(pages[0].contractId);
      pages.push(page); cursor = page.nextCursor;
    } while (cursor);
    expect(pages.at(-1).complete).toBe(true);
    expect(pages).toHaveLength(pages[0].pageCount);
    const source = pages.map(page => page.content).join("");
    expect(JSON.parse(source)).toEqual(contractFor(kind));
    expect(pages[0].contractId).toBe(`sha256:${createHash("sha256").update(source).digest("hex")}`);
  });
  it("retains legacy input and requires explicit paged mode for cursors", () => {
    expect(assistantTools.creatorcrew_contract.schema.parse({ kind: "plan" })).toEqual({ kind: "plan" });
    const cursor = contractPageFor("plan").nextCursor;
    expect(cursor).toBeTruthy();
    expect(assistantTools.creatorcrew_contract.schema.safeParse({ kind: "plan", cursor }).success).toBe(false);
    expect(assistantTools.creatorcrew_contract.schema.safeParse({ kind: "plan", format: "paged", cursor }).success).toBe(true);
  });
  it.each(["", "../../private", "v1.plan.hash.1", `v1.plan.${"a".repeat(64)}.-1`, `v1.plan.${"a".repeat(64)}.01`])("rejects malformed cursor without echoing it: %s", cursor => {
    expect(() => contractPageFor("plan", cursor)).toThrow("Invalid contract cursor");
  });
  it("rejects a cursor for another kind, changed contract and beyond the final page", () => {
    const first = contractPageFor("plan");
    expect(() => contractPageFor("foundation", first.nextCursor)).toThrow("Invalid contract cursor");
    expect(() => contractPageFor("plan", `v1.plan.${"0".repeat(64)}.1`)).toThrow("contract changed");
    expect(() => contractPageFor("plan", `v1.plan.${first.contractId.slice(7)}.999999`)).toThrow("past the final page");
  });
  it("does not weaken required plan fields or the original structural contract", () => {
    expect(assistantPlanSchema.safeParse(plan()).success).toBe(true);
    expect([...PLAN_REQUIRED_FIELDS].sort()).toEqual([...contractFor("plan").required].sort());
    for (const name of Object.keys(PRIVATE_WRITE_FIELDS)) {
      const schema = assistantTools[name].schema;
      expect(Object.keys(schema.shape).sort()).toEqual([...PRIVATE_WRITE_FIELDS[name]].sort());
    }
  });
});

describe("private write structural preflight before any network", () => {
  it.each(Object.keys(PRIVATE_WRITE_FIELDS))("never sends an empty %s write", async name => {
    const fetchImpl = vi.fn(), loadConfig = vi.fn(async () => config);
    const handler = await ready({ fetchImpl, loadConfig });
    const result = await handler(call(name, {}));
    expect(result.result.isError).toBe(true);
    expect(JSON.stringify(result)).toContain("nothing was saved");
    expect(JSON.stringify(result)).toContain("required");
    expect(loadConfig).not.toHaveBeenCalled(); expect(fetchImpl).not.toHaveBeenCalled();
  });
  it.each([null, "secret-text-not-to-echo", [], { requestId: "bad" }])("blocks incomplete/wrong-type idea input without disclosing content", async input => {
    const fetchImpl = vi.fn(), handler = await ready({ loadConfig: async () => config, fetchImpl });
    const result = await handler(call("creatorcrew_save_idea", input));
    expect(result.result.isError).toBe(true); expect(fetchImpl).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("secret-text-not-to-echo");
  });
  it("blocks nested incomplete plan writes and never exposes arbitrary field names", async () => {
    const fetchImpl = vi.fn(), handler = await ready({ loadConfig: async () => config, fetchImpl });
    const input = savedPlan(); delete input.plan.script[0].visual;
    const result = await handler(call("creatorcrew_save_plan", input));
    expect(result.result.isError).toBe(true); expect(JSON.stringify(result)).toContain("script[0].visual");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(privateWriteInputError("creatorcrew_save_idea", { ...idea(), "secret-unknown-field": "secret-data" })).not.toContain("secret-");
  });
  it("checks all required nested schema fields including an optional supplied specialist team", () => {
    // Traverse the authoritative schema only in tests to detect static preflight drift.
    const all = [];
    function paths(schema, value, path = []) {
      if (schema.type === "object" && value && typeof value === "object") for (const key of schema.required ?? []) {
        all.push([...path, key]); paths(schema.properties[key], value[key], [...path, key]);
      }
      if (schema.type === "array" && Array.isArray(value) && value.length) paths(schema.items, value[0], [...path, 0]);
      if (schema.type === "object" && value && schema.properties?.crew && value.crew) paths(schema.properties.crew, value.crew, [...path, "crew"]);
    }
    const original = savedPlan();
    paths(contractFor("plan"), original.plan, ["plan"]);
    expect(all.length).toBeGreaterThan(100);
    for (const path of all) {
      const input = structuredClone(original); let owner = input;
      for (const key of path.slice(0, -1)) owner = owner[key];
      delete owner[path.at(-1)];
      expect(assistantTools.creatorcrew_save_plan.schema.safeParse(input).success, path.join(".")).toBe(false);
      expect(privateWriteInputError("creatorcrew_save_plan", input), path.join(".")).toBeTruthy();
    }
  });
  it.each([["creatorcrew_save_idea", idea], ["creatorcrew_save_plan", savedPlan], ["creatorcrew_save_reply_draft", reply]])("forwards valid %s unchanged, leaving authoritative validation on the server", async (name, makeInput) => {
    const fetchImpl = vi.fn(async () => Response.json({ ok: true, result: { ok: true, approved: false } }));
    const input = makeInput(); expect(assistantTools[name].schema.safeParse(input).success).toBe(true);
    expect(privateWriteInputError(name, input)).toBeNull();
    const handler = await ready({ loadConfig: async () => config, fetchImpl });
    expect((await handler(call(name, input))).result.isError).toBe(false);
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({ operation: "call", name, arguments: input });
  });
  it("does not make validation substitute for user permission or trigger paid repair", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ ok: true, result: { ok: false, issues: ["Review grounding"], saved: false, modelCallsByCreatorCrew: 0 } }));
    const handler = await ready({ loadConfig: async () => config, fetchImpl });
    expect((await handler(call("creatorcrew_save_plan", savedPlan()))).result.isError).toBe(true);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });
});
