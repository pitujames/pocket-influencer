import {it,expect,vi,beforeEach,afterEach} from "vitest";
import {threadsSource} from "@/research/connected";
import {testDNA} from "./fixtures/crew-plan";

const originalFetch = globalThis.fetch;

beforeEach(()=>{
  vi.restoreAllMocks();
});

afterEach(()=>{
  globalThis.fetch = originalFetch;
});

it("reports health correctly based on connection token presence",()=>{
  expect(threadsSource.health()).toEqual({
    platform:"threads",
    status:"needs_connection",
    reason:"Connect Threads public keyword search",
  });
  expect(threadsSource.health({accessToken:""})).toEqual({
    platform:"threads",
    status:"needs_connection",
    reason:"Connect Threads public keyword search",
  });
  expect(threadsSource.health({accessToken:"valid-token"})).toEqual({
    platform:"threads",
    status:"available",
    reason:"Threads public keyword search account signals",
  });
});

it("returns empty array immediately when access token is missing",async()=>{
  const fetchMock = vi.fn();
  globalThis.fetch = fetchMock;

  const results = await threadsSource.search({
    dna: testDNA,
    limit: 10,
  });

  expect(results).toEqual([]);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("returns public trend evidence on successful keyword search results",async()=>{
  const mockPosts = [
    {
      id: "thread-101",
      text: "Trying the ultimate street food challenge in Nashik!",
      permalink: "https://www.threads.net/@streetfoodie/post/101",
      timestamp: "2026-11-09T12:00:00Z",
      username: "streetfoodie",
    },
    {
      id: "thread-102",
      text: "Best budget food games with friends",
      permalink: "https://www.threads.net/@foodgames/post/102",
      timestamp: "2026-11-09T14:30:00Z",
      username: "foodgames",
    },
  ];

  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ data: mockPosts }),
  });
  globalThis.fetch = fetchMock;

  const results = await threadsSource.search({
    dna: testDNA,
    limit: 5,
    accessToken: "valid-threads-token",
  });

  expect(results.length).toBe(2);
  expect(results[0].platform).toBe("threads");
  expect(results[0].signalType).toBe("public_trend");
  expect(results[0].url).toBe("https://www.threads.net/@streetfoodie/post/101");
  expect(results[0].title).toBe("Trying the ultimate street food challenge in Nashik!");
  expect(results[0].excerpt).toContain("@streetfoodie");
  expect(results[1].url).toBe("https://www.threads.net/@foodgames/post/102");
  expect(results[1].signalType).toBe("public_trend");
});

it("deduplicates posts by permalink and respects limit",async()=>{
  const duplicatePosts = [
    {
      id: "thread-dup",
      text: "Duplicate viral challenge",
      permalink: "https://www.threads.net/@viral/post/999",
      timestamp: "2026-11-08T10:00:00Z",
      username: "viral",
    },
  ];

  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ data: duplicatePosts }),
  });
  globalThis.fetch = fetchMock;

  const results = await threadsSource.search({
    dna: testDNA,
    limit: 1,
    accessToken: "valid-threads-token",
  });

  expect(results.length).toBe(1);
  expect(results[0].url).toBe("https://www.threads.net/@viral/post/999");
});

it("falls back to own account history when keyword search returns empty data",async()=>{
  const ownPosts = [
    {
      id: "me-1",
      text: "Our own channel episode teaser",
      permalink: "https://www.threads.net/@tasteanddare/post/555",
      timestamp: "2026-11-07T08:00:00Z",
      username: "tasteanddare",
    },
  ];

  const fetchMock = vi.fn().mockImplementation(async (url: string | URL) => {
    const urlStr = url.toString();
    if (urlStr.includes("keyword_search")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: [] }),
      };
    }
    if (urlStr.includes("/me/threads")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: ownPosts }),
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  });
  globalThis.fetch = fetchMock;

  const results = await threadsSource.search({
    dna: testDNA,
    limit: 5,
    accessToken: "valid-threads-token",
  });

  expect(results.length).toBe(1);
  expect(results[0].platform).toBe("threads");
  expect(results[0].signalType).toBe("account_history");
  expect(results[0].url).toBe("https://www.threads.net/@tasteanddare/post/555");
  expect(results[0].excerpt).toContain("Own Threads history—public keyword search returned no usable result");
});

it("returns empty array when both keyword search and fallback return empty",async()=>{
  const fetchMock = vi.fn().mockImplementation(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: [] }),
  }));
  globalThis.fetch = fetchMock;

  const results = await threadsSource.search({
    dna: testDNA,
    limit: 5,
    accessToken: "valid-threads-token",
  });

  expect(results).toEqual([]);
});

it("surfaces rejection on expired connection or unauthorized (401)",async()=>{
  const fetchMock = vi.fn().mockImplementation(async (url: string | URL) => {
    const urlStr = url.toString();
    if (urlStr.includes("keyword_search")) {
      return { ok: false, status: 401, json: async () => ({ error: { message: "Token expired" } }) };
    }
    return { ok: false, status: 401, json: async () => ({ error: { message: "Token expired" } }) };
  });
  globalThis.fetch = fetchMock;

  await expect(threadsSource.search({
    dna: testDNA,
    limit: 5,
    accessToken: "expired-token",
  })).rejects.toThrow("Source returned 401");
});

it("surfaces rejection on rate limit (429)",async()=>{
  const fetchMock = vi.fn().mockImplementation(async (url: string | URL) => {
    const urlStr = url.toString();
    if (urlStr.includes("keyword_search")) {
      return { ok: false, status: 429, json: async () => ({ error: { message: "Rate limit reached" } }) };
    }
    return { ok: false, status: 429, json: async () => ({ error: { message: "Rate limit reached" } }) };
  });
  globalThis.fetch = fetchMock;

  await expect(threadsSource.search({
    dna: testDNA,
    limit: 5,
    accessToken: "rate-limited-token",
  })).rejects.toThrow("Source returned 429");
});

it("surfaces rejection on permissions error (403)",async()=>{
  const fetchMock = vi.fn().mockImplementation(async (url: string | URL) => {
    const urlStr = url.toString();
    if (urlStr.includes("keyword_search")) {
      return { ok: false, status: 403, json: async () => ({ error: { message: "Threads search permission required" } }) };
    }
    return { ok: false, status: 403, json: async () => ({ error: { message: "Threads search permission required" } }) };
  });
  globalThis.fetch = fetchMock;

  await expect(threadsSource.search({
    dna: testDNA,
    limit: 5,
    accessToken: "no-perm-token",
  })).rejects.toThrow("Source returned 403");
});
