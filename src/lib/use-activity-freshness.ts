"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";

export interface ActivityFreshnessOptions {
  enabled?: boolean;
  intervalMs?: number;
  minIntervalMs?: number;
  maxBackoffMs?: number;
  isDrafting?: () => boolean;
}

export interface FreshnessControllerOptions {
  refresh: () => void | Promise<unknown>;
  intervalMs?: number;
  minIntervalMs?: number;
  maxBackoffMs?: number;
  isDrafting?: () => boolean;
  doc?: {
    hidden: boolean;
    visibilityState: DocumentVisibilityState;
    activeElement?: Element | null;
    addEventListener: (type: string, listener: EventListener) => void;
    removeEventListener: (type: string, listener: EventListener) => void;
  };
}

/**
 * Pure freshness controller managing intervals, visibility events,
 * in-flight completion tracking, and exponential backoff on failures.
 */
export function createActivityFreshnessController({
  refresh,
  intervalMs = 25_000,
  minIntervalMs = 8_000,
  maxBackoffMs = 120_000,
  isDrafting,
  doc = typeof document !== "undefined" ? document : undefined,
}: FreshnessControllerOptions) {
  let isRefreshing = false;
  let lastRefreshTime = 0;
  let failureCount = 0;
  let intervalTimer: ReturnType<typeof setInterval> | null = null;
  let backoffTimer: ReturnType<typeof setTimeout> | null = null;
  let unlockTimer: ReturnType<typeof setTimeout> | null = null;
  let destroyed = false;

  const userIsTyping = () => {
    if (isDrafting && isDrafting()) return true;
    if (doc?.activeElement) {
      const tag = doc.activeElement.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return true;
      if (doc.activeElement.getAttribute("contenteditable") === "true") return true;
    }
    return false;
  };

  const scheduleNext = (delayMs: number) => {
    if (destroyed) return;
    if (intervalTimer) clearInterval(intervalTimer);
    if (backoffTimer) clearTimeout(backoffTimer);

    backoffTimer = setTimeout(() => {
      triggerRefresh();
      // Resume regular interval after backoff attempt
      if (!destroyed) {
        intervalTimer = setInterval(triggerRefresh, intervalMs);
      }
    }, delayMs);
  };

  const triggerRefresh = () => {
    if (destroyed) return false;
    if (doc && doc.hidden) return false;
    if (isRefreshing) return false;
    if (userIsTyping()) return false;

    const now = Date.now();
    if (now - lastRefreshTime < minIntervalMs) return false;

    isRefreshing = true;
    lastRefreshTime = now;

    try {
      const result = refresh();
      if (result && typeof (result as Promise<unknown>).then === "function") {
        (result as Promise<unknown>)
          .then(() => {
            if (destroyed) return;
            failureCount = 0;
            isRefreshing = false;
          })
          .catch(() => {
            if (destroyed) return;
            failureCount++;
            isRefreshing = false;
            const backoff = Math.min(intervalMs * Math.pow(1.5, failureCount), maxBackoffMs);
            scheduleNext(backoff);
          });
        return true;
      } else {
        failureCount = 0;
        // Brief lock debounce for synchronous refresh
        unlockTimer = setTimeout(() => {
          if (!destroyed) isRefreshing = false;
        }, 800);
        return true;
      }
    } catch {
      failureCount++;
      isRefreshing = false;
      const backoff = Math.min(intervalMs * Math.pow(1.5, failureCount), maxBackoffMs);
      scheduleNext(backoff);
      return false;
    }
  };

  intervalTimer = setInterval(triggerRefresh, intervalMs);

  const onVisibilityChange = () => {
    if (destroyed) return;
    if (doc && doc.visibilityState === "visible") {
      const elapsed = Date.now() - lastRefreshTime;
      if (elapsed >= minIntervalMs) {
        triggerRefresh();
      }
    }
  };

  if (doc) {
    doc.addEventListener("visibilitychange", onVisibilityChange as EventListener);
  }

  return {
    triggerNow: triggerRefresh,
    getInFlight: () => isRefreshing,
    getFailureCount: () => failureCount,
    destroy: () => {
      destroyed = true;
      if (intervalTimer) clearInterval(intervalTimer);
      if (backoffTimer) clearTimeout(backoffTimer);
      if (unlockTimer) clearTimeout(unlockTimer);
      if (doc) {
        doc.removeEventListener("visibilitychange", onVisibilityChange as EventListener);
      }
      isRefreshing = false;
    },
  };
}

/**
 * Safe router retrieval wrapper for both App Router and static/SSR tests.
 */
function safeUseRouter() {
  try {
    return useRouter();
  } catch {
    return null;
  }
}

/**
 * Lightweight hook that refreshes visible server component data after background changes,
 * without triggering provider calls, public actions, or resetting unsaved client state.
 */
export function useActivityFreshness({
  enabled = true,
  intervalMs = 25_000,
  minIntervalMs = 8_000,
  maxBackoffMs = 120_000,
  isDrafting,
}: ActivityFreshnessOptions = {}) {
  const router = safeUseRouter();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!enabled || !router) return;
    const controller = createActivityFreshnessController({
      refresh: () => {
        if (isPending) return;
        return new Promise<void>((resolve) => {
          startTransition(() => {
            router.refresh();
            resolve();
          });
        });
      },
      intervalMs,
      minIntervalMs,
      maxBackoffMs,
      isDrafting: () => (isPending || (isDrafting ? isDrafting() : false)),
    });
    return () => controller.destroy();
  }, [enabled, intervalMs, minIntervalMs, maxBackoffMs, isDrafting, router, startTransition, isPending]);
}
