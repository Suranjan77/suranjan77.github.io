// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import GeneticAlgorithmScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData")
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe("GeneticAlgorithmScene frame", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<NonNullable<LessonContextValue["report"]>>>;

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
    report = vi.fn();
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
  });

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({
    slug: "genetic-algorithm",
    step: 0,
    stepCount: 2,
    setStep: () => {},
    markReady: () => {},
    report,
    ...over,
  });

  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <GeneticAlgorithmScene />
        </LessonContext.Provider>,
      );
    });
  }

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const key = (el: HTMLElement, k: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); });
  };

  it("mounts scatter wheel and season crank in tab order at step 1 arrival", async () => {
    await render({ step: 0 });
    const s = sliders();
    expect(s).toHaveLength(2);
    expect(s[0].getAttribute("aria-label")).toBe("scatter wheel");
    expect(s[0].getAttribute("aria-valuemin")).toBe("0.02");
    expect(s[0].getAttribute("aria-valuemax")).toBe("0.85");
    expect(s[0].getAttribute("aria-valuenow")).toBe("0.25");
    expect(s[1].getAttribute("aria-label")).toBe("season crank");
    expect(s[1].getAttribute("aria-valuenow")).toBe("0");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("passes step 1 after cranking to season 12 with sigma = 0.25", async () => {
    await render({ step: 0 });
    const crank = sliders()[1];
    for (let i = 0; i < 12; i++) key(crank, "ArrowRight");
    expect(crank.getAttribute("aria-valuetext")).toBe("season 12");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("passes step 2 after witnessing both scatter extremes (Home 0.02 and End 0.85)", async () => {
    await render({ step: 1 });
    const wheel = sliders()[0];
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    key(wheel, "Home");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.02");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    key(wheel, "End");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.85");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
