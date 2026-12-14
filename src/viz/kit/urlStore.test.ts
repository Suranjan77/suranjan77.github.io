// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { cancelPendingUrl, flushUrl, replaceUrl, useHydrated } from "./urlStore";

function Probe() {
  const hydrated = useHydrated();
  return createElement("span", { "data-ready": hydrated ? "true" : undefined }, hydrated ? "client" : "server");
}

describe("urlStore", () => {
  afterEach(() => {
    cancelPendingUrl();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reports false during server rendering so static HTML omits ready markers", () => {
    expect(renderToStaticMarkup(createElement(Probe))).toBe("<span>server</span>");
  });

  it("commits discrete URL updates immediately and coalesces rapid drag updates", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T14:00:00Z"));
    window.history.replaceState(null, "", "/atlas/calculus/gradients");
    const spy = vi.spyOn(window.history, "replaceState");

    // Leading update runs synchronously
    replaceUrl((url) => url.searchParams.set("x", "1"));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(window.location.search).toBe("?x=1");

    // Rapid intermediate updates coalesce onto one trailing write
    replaceUrl((url) => url.searchParams.set("x", "1.2"));
    replaceUrl((url) => url.searchParams.set("y", "0.5"));
    expect(spy).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(100);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(window.location.search).toBe("?x=1.2&y=0.5");

    // flushUrl commits any pending write synchronously (e.g. on pointerup or copy)
    replaceUrl((url) => url.searchParams.set("x", "2"));
    expect(spy).toHaveBeenCalledTimes(2);
    flushUrl();
    expect(spy).toHaveBeenCalledTimes(3);
    expect(window.location.search).toBe("?x=2&y=0.5");
  });
});
