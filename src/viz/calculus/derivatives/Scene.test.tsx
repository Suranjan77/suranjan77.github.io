// @vitest-environment jsdom
/**
 * DerivativesScene — verifies the five controls and their tab order, screen-reader
 * phrasings, step arrivals, caption box placement, level-book live voice, and step checks.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import DerivativesScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData")
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop === "getTransform") return () => ({ inverse: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) });
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe("DerivativesScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<LessonContextValue["report"]>>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.matchMedia = vi.fn((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = {
      load: () => Promise.resolve([]),
    };
    (globalThis as { Path2D?: unknown }).Path2D = class {
      moveTo() {}
      lineTo() {}
      closePath() {}
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => stubContext());
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    report = vi.fn<LessonContextValue["report"]>();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({
    slug: "derivatives",
    step: 0,
    stepCount: 5,
    setStep: () => {},
    markReady: () => {},
    report,
    ...over,
  });

  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <DerivativesScene />
        </LessonContext.Provider>,
      );
    });
  }

  const controls = () => [
    ...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] .plate-control'),
  ];
  const pressKey = (el: HTMLElement, key: string, shiftKey = false) => {
    act(() => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
    });
  };

  it("mounts the five controls in exact tab order with plain screen-reader labels", async () => {
    await render();
    const list = controls();
    expect(list).toHaveLength(5);
    expect(list.map((el) => el.getAttribute("aria-label"))).toEqual([
      "near sight staff on the road",
      "far sight staff on the road",
      "run rack from 2 down to 0.001",
      "run the far staff right up to the near one",
      "road sheet",
    ]);
    expect(list[0].getAttribute("aria-valuetext")).toContain("chainage 620");
    expect(list[0].getAttribute("aria-valuetext")).toContain("320 beyond");
    expect(list[2].getAttribute("aria-valuetext")).toContain("down to 0.001");
    expect(list[4].getAttribute("role")).toBe("radiogroup");
  });

  it("step 1 reports met once the near staff is dragged along the road", async () => {
    await render({ step: 0 });
    expect(report).toHaveBeenCalledWith({ met: false, notes: [] });
    const near = controls()[0];
    pressKey(near, "ArrowRight", true);
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("step 2 reports met once the rack is walked all the way in", async () => {
    await render({ step: 1 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const rack = controls()[2];
    pressKey(rack, "End");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("step 5 lands on the broken road at chainage 900 and reports met after sighting left then right", async () => {
    await render({ step: 4 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const live = document.querySelector<HTMLElement>('[data-layer="overlay"] .plate-book')!;
    expect(live.textContent).toContain("900");
    const near = controls()[0];
    pressKey(near, "ArrowLeft");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    pressKey(near, "ArrowRight");
    pressKey(near, "ArrowRight");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("uses the dedicated footer caption band and mounts the equations legend inside SAFE", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    expect(cap.style.left).toBe("");
    const legend = document.querySelector<HTMLElement>('[data-layer="legend"]')!;
    expect(legend.hidden).toBe(false);
  });
});
