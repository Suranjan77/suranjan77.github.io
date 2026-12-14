"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** False during static HTML generation, true once hydrated in the browser. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

let lastReplaceAt = -Infinity;
let pendingUrl: URL | null = null;
let timerId = 0;
let listenersBound = false;
const THROTTLE_MS = 80;

function ensureFlushListeners() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  window.addEventListener("pointerup", flushUrl, { passive: true });
  window.addEventListener("pointercancel", flushUrl, { passive: true });
  window.addEventListener("keyup", flushUrl, { passive: true });
  window.addEventListener("pagehide", flushUrl);
}

/** Immediately commits any pending URL update to history.replaceState. */
export function flushUrl(): void {
  if (timerId) {
    clearTimeout(timerId);
    timerId = 0;
  }
  if (pendingUrl && typeof window !== "undefined") {
    const next = pendingUrl;
    pendingUrl = null;
    lastReplaceAt = performance.now();
    if (next.href !== window.location.href) {
      window.history.replaceState(window.history.state, "", next);
    }
  }
}

/** Drops any pending throttled URL write (e.g. when popstate restores an older entry). */
export function cancelPendingUrl(): void {
  if (timerId) {
    clearTimeout(timerId);
    timerId = 0;
  }
  pendingUrl = null;
}

/**
 * Leading + trailing throttled history.replaceState.
 * Discrete clicks/keypresses update synchronously; high-frequency drags coalesce
 * to avoid Safari's replaceState rate limit and router overhead, flushing on pointerup.
 */
export function replaceUrl(mutate: (url: URL) => void): void {
  if (typeof window === "undefined") return;
  ensureFlushListeners();
  const next = pendingUrl ? new URL(pendingUrl.href) : new URL(window.location.href);
  mutate(next);
  if (!pendingUrl && next.href === window.location.href) return;
  pendingUrl = next;
  const now = performance.now();
  const elapsed = now - lastReplaceAt;
  if (elapsed >= THROTTLE_MS) {
    flushUrl();
  } else if (!timerId) {
    timerId = window.setTimeout(flushUrl, THROTTLE_MS - elapsed);
  }
}
