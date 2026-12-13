// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import DistributionsScene, { LAYOUT } from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") {
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      }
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

describe("DistributionsScene frame", () => {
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
    slug: "distributions-and-sampling",
    step: 0,
    stepCount: 6,
    setStep: () => {},
    markReady: () => {},
    report,
    ...over,
  });

  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <DistributionsScene />
        </LessonContext.Provider>,
      );
    });
  }

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];

  it("pins the design's layout constants", () => {
    expect(LAYOUT.gate).toEqual({ x: 430, y: 258, r: 90, throatY: 255 });
    expect(LAYOUT.floor.x1 - LAYOUT.floor.x0).toBe(40 * LAYOUT.floor.binW);
    expect(LAYOUT.inset[2]).toBeLessThan(LAYOUT.border[2]);
  });

  it("mounts a single hold control for the gate with screen-reader text and no pull ruler", async () => {
    await render({ step: 0 });
    const s = sliders();
    expect(s).toHaveLength(1);
    expect(s[0].getAttribute("aria-label")).toBe("hold to pour grain");
    expect(s[0].getAttribute("aria-roledescription")).toBe("press and hold");
    expect(s[0].getAttribute("aria-valuenow")).toBe("0");
    expect(s[0].getAttribute("aria-valuetext")).toBe("hold to pour grain; n draws: 0 of 2,000");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("step 2 starts unmet at n = 0; step 3 starts met at n = 2,000", async () => {
    await render({ step: 1 });
    expect(sliders()[0].getAttribute("aria-valuenow")).toBe("0");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });

    await render({ step: 2 });
    expect(sliders()[0].getAttribute("aria-valuenow")).toBe("100");
    expect(sliders()[0].getAttribute("aria-valuetext")).toBe("hold to pour grain; n draws: 2000 of 2,000");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
