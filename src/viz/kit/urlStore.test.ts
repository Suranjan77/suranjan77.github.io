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

  it("commits a button edit made after pointerup before the next navigation", () => {
    vi.useFakeTimers();
    window.history.replaceState(null, "", "/atlas/calculus/gradients");
    replaceUrl((url) => url.searchParams.set("angle", "180"));
    window.dispatchEvent(new Event("pointerup"));
    const button = document.createElement("button");
    document.body.append(button);
    button.onclick = () => replaceUrl((url) => url.searchParams.set("overlay", "1"));
    button.click();
    button.remove();
    expect(window.location.search).toBe("?angle=180&overlay=1");
  });

  it("never rewrites the homepage with a previous lesson's trailing edit", () => {
    vi.useFakeTimers();
    window.history.replaceState(null, "", "/atlas/calculus/gradients");
    replaceUrl((url) => url.searchParams.set("x", "1"));
    flushUrl();
    replaceUrl((url) => url.searchParams.set("x", "2"));
    window.history.pushState(null, "", "/");
    vi.advanceTimersByTime(100);
    expect(window.location.pathname + window.location.search).toBe("/");
  });
});
