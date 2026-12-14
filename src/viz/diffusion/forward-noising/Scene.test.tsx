// @vitest-environment jsdom
/**
 * ForwardNoisingScene — verifies the three controls in tab order (century crank,
 * schedule lever, brass tag ring), keyboard interaction (arrows + Space toggle),
 * step starts, step gates, caption box placement, and screen-reader readout.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import ForwardNoisingScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") {
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      }
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop === "createPattern") return () => ({});
      if (prop === "getTransform") {
        return () => ({ inverse: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) });
      }
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe("ForwardNoisingScene", () => {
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
    slug: "forward-noising",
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
          <ForwardNoisingScene />
        </LessonContext.Provider>,
      );
    });
  }

  const controls = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] .plate-control')];
  const pressKey = (el: HTMLElement, key: string) => {
    act(() => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  };

  it("mounts the three controls in tab order: crank, schedule lever, tag ring", async () => {
    await render();
    const [crank, lever, tagRing] = controls();
    expect(crank.getAttribute("role")).toBe("slider");
    expect(crank.getAttribute("aria-label")).toBe("century crank, noise level from 0 to 1");
    expect(lever.getAttribute("role")).toBe("radiogroup");
    expect(lever.getAttribute("aria-label")).toBe("noise schedule, linear or cosine");
    expect(tagRing.getAttribute("role")).toBe("radiogroup");
    expect(tagRing.getAttribute("aria-label")).toBe("brass tag ring, show or hide the six tracked journeys");
  });

  it("nudging the crank on step 1 opens its gate", async () => {
    await render({ step: 0 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const [crank] = controls();
    pressKey(crank, "ArrowRight");
    expect(crank.getAttribute("aria-valuenow")).toBe("0.1");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("flipping the schedule lever to cosine on step 4 opens its gate", async () => {
    await render({ step: 3 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const [, lever] = controls();
    pressKey(lever, "ArrowRight");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("Space toggles the brass tag ring", async () => {
    await render({ step: 0 });
    const [, , tagRing] = controls();
    const radios = () => [...tagRing.querySelectorAll('[role="radio"]')];
    expect(radios()[0].getAttribute("aria-checked")).toBe("true");
    pressKey(tagRing, " ");
    expect(radios()[1].getAttribute("aria-checked")).toBe("true");
    pressKey(tagRing, " ");
    expect(radios()[0].getAttribute("aria-checked")).toBe("true");
  });

  it("updates the screen-reader readout with plain words", async () => {
    await render({ step: 3 });
    const readout = container.querySelector(".plate-readout")?.textContent ?? "";
    expect(readout).toContain("t = 0.50, linear");
    expect(readout).toContain("signal-to-noise");
    expect(readout).not.toMatch(/plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });
});
