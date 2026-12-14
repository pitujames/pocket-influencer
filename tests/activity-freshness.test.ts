import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { createActivityFreshnessController } from "@/lib/use-activity-freshness";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it("refreshes on recurring interval when tab is visible", () => {
  const refresh = vi.fn();
  const mockDoc = {
    hidden: false,
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const controller = createActivityFreshnessController({
    refresh,
    intervalMs: 10_000,
    minIntervalMs: 5_000,
    doc: mockDoc,
  });

  expect(refresh).not.toHaveBeenCalled();

  vi.advanceTimersByTime(10_000);
  expect(refresh).toHaveBeenCalledTimes(1);

  vi.advanceTimersByTime(10_000);
  expect(refresh).toHaveBeenCalledTimes(2);

  controller.destroy();
  vi.advanceTimersByTime(10_000);
  expect(refresh).toHaveBeenCalledTimes(2);
});

it("pauses recurring refresh while document is hidden and resumes on visibility change", () => {
  const refresh = vi.fn();
  let visibilityListener: EventListener | null = null;
  const mockDoc = {
    hidden: true,
    visibilityState: "hidden" as DocumentVisibilityState,
    addEventListener: vi.fn((event, listener) => {
      if (event === "visibilitychange") visibilityListener = listener;
    }),
    removeEventListener: vi.fn(),
  };

  const controller = createActivityFreshnessController({
    refresh,
    intervalMs: 10_000,
    minIntervalMs: 5_000,
    doc: mockDoc,
  });

  // Timer fires while tab is hidden -> no refresh
  vi.advanceTimersByTime(20_000);
  expect(refresh).not.toHaveBeenCalled();

  // Tab becomes visible -> trigger visibility listener
  mockDoc.hidden = false;
  mockDoc.visibilityState = "visible";
  visibilityListener!(new Event("visibilitychange"));

  expect(refresh).toHaveBeenCalledTimes(1);
  controller.destroy();
});

it("prevents overlapping or rapid refresh storms within minIntervalMs", () => {
  const refresh = vi.fn();
  const mockDoc = {
    hidden: false,
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const controller = createActivityFreshnessController({
    refresh,
    intervalMs: 20_000,
    minIntervalMs: 5_000,
    doc: mockDoc,
  });

  // First manual trigger succeeds
  const first = controller.triggerNow();
  expect(first).toBe(true);
  expect(refresh).toHaveBeenCalledTimes(1);

  // Immediate second manual trigger within 5s is blocked
  vi.advanceTimersByTime(1_000);
  const second = controller.triggerNow();
  expect(second).toBe(false);
  expect(refresh).toHaveBeenCalledTimes(1);

  // After minIntervalMs elapsed, trigger succeeds
  vi.advanceTimersByTime(5_000);
  const third = controller.triggerNow();
  expect(third).toBe(true);
  expect(refresh).toHaveBeenCalledTimes(2);

  controller.destroy();
});

it("tracks async in-flight completion and prevents overlapping refreshes until resolved", async () => {
  let resolvePromise: () => void = () => {};
  const asyncRefresh = vi.fn(() => {
    return new Promise<void>((resolve) => {
      resolvePromise = resolve;
    });
  });

  const mockDoc = {
    hidden: false,
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const controller = createActivityFreshnessController({
    refresh: asyncRefresh,
    intervalMs: 10_000,
    minIntervalMs: 2_000,
    doc: mockDoc,
  });

  controller.triggerNow();
  expect(asyncRefresh).toHaveBeenCalledTimes(1);
  expect(controller.getInFlight()).toBe(true);

  // While in flight, further triggers are blocked even after minIntervalMs
  vi.advanceTimersByTime(3_000);
  const blocked = controller.triggerNow();
  expect(blocked).toBe(false);
  expect(asyncRefresh).toHaveBeenCalledTimes(1);

  // Resolve the in-flight promise
  resolvePromise();
  await Promise.resolve(); // drain microtasks

  expect(controller.getInFlight()).toBe(false);

  // Now next trigger succeeds
  vi.advanceTimersByTime(3_000);
  const allowed = controller.triggerNow();
  expect(allowed).toBe(true);
  expect(asyncRefresh).toHaveBeenCalledTimes(2);

  controller.destroy();
});

it("applies exponential failure backoff on errors and resets on recovery", async () => {
  let shouldFail = true;
  const flakyRefresh = vi.fn(() => {
    if (shouldFail) {
      return Promise.reject(new Error("Server busy"));
    }
    return Promise.resolve();
  });

  const mockDoc = {
    hidden: false,
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const controller = createActivityFreshnessController({
    refresh: flakyRefresh,
    intervalMs: 10_000,
    minIntervalMs: 1_000,
    maxBackoffMs: 60_000,
    doc: mockDoc,
  });

  // Trigger 1 fails
  controller.triggerNow();
  await vi.advanceTimersByTimeAsync(0);
  expect(controller.getFailureCount()).toBe(1);

  // Backoff delay is scheduled (10_000 * 1.5^1 = 15_000)
  vi.advanceTimersByTime(10_000); // 10s not enough
  expect(flakyRefresh).toHaveBeenCalledTimes(1);

  await vi.advanceTimersByTimeAsync(5_500); // reaches 15.5s, retries
  expect(flakyRefresh).toHaveBeenCalledTimes(2);

  // Trigger 2 fails again
  await vi.advanceTimersByTimeAsync(0);
  expect(controller.getFailureCount()).toBe(2);

  // Next backoff is 10_000 * 1.5^2 = 22_500
  // Fix the server
  shouldFail = false;
  await vi.advanceTimersByTimeAsync(23_000);
  expect(flakyRefresh).toHaveBeenCalledTimes(3);

  // Success resets failure count
  await vi.advanceTimersByTimeAsync(0);
  expect(controller.getFailureCount()).toBe(0);

  controller.destroy();
});

it("pauses refresh when user is actively drafting in an input element", () => {
  const refresh = vi.fn();
  const mockInput = { tagName: "TEXTAREA", getAttribute: () => null } as unknown as Element;
  let activeEl: Element | null = mockInput;
  const mockDoc = {
    hidden: false,
    visibilityState: "visible" as DocumentVisibilityState,
    get activeElement() {
      return activeEl;
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const controller = createActivityFreshnessController({
    refresh,
    intervalMs: 10_000,
    minIntervalMs: 5_000,
    doc: mockDoc,
  });

  // Firing while user is typing in textarea is deferred
  vi.advanceTimersByTime(10_000);
  expect(refresh).not.toHaveBeenCalled();

  // User unfocuses textarea
  activeEl = null;

  vi.advanceTimersByTime(10_000);
  expect(refresh).toHaveBeenCalledTimes(1);

  controller.destroy();
});

it("cleans up all intervals, backoff timers, and listeners on destroy", () => {
  const refresh = vi.fn(() => Promise.reject(new Error("err")));
  const mockDoc = {
    hidden: false,
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const controller = createActivityFreshnessController({
    refresh,
    intervalMs: 5_000,
    doc: mockDoc,
  });

  controller.triggerNow();
  controller.destroy();

  // Advance time significantly - nothing should fire after destroy
  vi.advanceTimersByTime(60_000);
  expect(mockDoc.removeEventListener).toHaveBeenCalled();
  expect(refresh).toHaveBeenCalledTimes(1); // only the initial one
});
