// @vitest-environment jsdom
/**
 * MaximumLikelihoodScene — the frame's wiring, not its pictures: the five controls and their
 * tab order, the stub flip on two carriage presses, both mesh extremes witnessed by hand,
 * the star–carriage mirror, and the keyboard path through step 4. The bellows' full press
 * needs frame ticks jsdom does not run — its descent is verified in the browser (Part D);
 * here only its registration and aria are pinned.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import MaximumLikelihoodScene from "./Scene";

// PlateStage navigates client-side; the test never does.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

/** jsdom ships no 2D canvas context; the sheet needs one, so hand it a no-op context. */
function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) { t[prop] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
}

describe("MaximumLikelihoodScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<LessonContextValue["report"]>>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the springs are skipped, so every set lands on its target
    // instantly and the aria values follow the keys without waiting for the frame loop.
    window.matchMedia = vi.fn((query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)", media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
    // jsdom ships no Path2D, and Ink.build() buckets every stroke into one — without
    // this the sheet's rebuild throws before the scene's controls ever exist.
    (globalThis as { Path2D?: unknown }).Path2D = class {
      moveTo() { /* the stub keeps no path */ }
      lineTo() { /* the stub keeps no path */ }
      closePath() { /* the stub keeps no path */ }
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => stubContext());
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    report = vi.fn<LessonContextValue["report"]>();
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
  });

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "maximum-likelihood", step: 0, stepCount: 4, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <MaximumLikelihoodScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: carriage, wheel, star, bellows. The lever is a
  // radiogroup, not a slider.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const radios = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("five controls in the design's tab order, reading the arrival state", async () => {
    await render();
    const s = sliders();
    expect(s).toHaveLength(4); // carriage, wheel, star, bellows — the lever is a radiogroup
    expect(s[0].getAttribute("aria-label")).toBe("where the sieve hangs");
    expect(s[0].getAttribute("aria-roledescription")).toBe("2D handle");
    expect(s[0].getAttribute("aria-valuenow")).toBe("50");            // μ = 1 is mid-rail
    expect(s[0].getAttribute("aria-valuetext")).toBe("centre 1.0");
    expect(s[1].getAttribute("aria-label")).toBe("mesh fineness");
    expect(s[1].getAttribute("aria-valuemin")).toBe("0.4");           // the mesh extremes…
    expect(s[1].getAttribute("aria-valuemax")).toBe("2");             // …are the dial's ends
    expect(s[1].getAttribute("aria-valuenow")).toBe("0.7");           // the correct mesh hung
    expect(s[1].getAttribute("aria-valuetext")).toBe("mesh spread 0.70");
    expect(s[2].getAttribute("aria-label")).toBe("centre and spread at once");
    expect(s[2].getAttribute("aria-valuenow")).toBe("50");
    expect(s[2].getAttribute("aria-valuetext")).toBe("centre 1.0, spread 0.70");
    expect(s[3].getAttribute("aria-label")).toBe("the bellows");
    expect(s[3].getAttribute("aria-roledescription")).toBe("press and hold");
    expect(s[3].getAttribute("aria-valuetext")).toBe("squeezed 0 per cent");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["the day's heaps", "the heaps and the stray sack"]);
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    // Step 0 at the arrival state: the mesh is right but no stem is a stub yet (ratio 0.204).
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("the carriage needs two presses before one stub stem drags the scale down", async () => {
    await render();
    const carriage = sliders()[0];
    turn(carriage, "ArrowLeft"); // μ 0.6 — ratio 0.062, past neither crossing yet
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    turn(carriage, "ArrowLeft"); // μ 0.2 — ratio 0.014: one stub stem in the tail
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    expect(carriage.getAttribute("aria-valuenow")).toBe("42");
    expect(carriage.getAttribute("aria-valuetext")).toBe("centre 0.2");
  });

  it("both mesh extremes are witnessed by hand — End coarse, Home fine", async () => {
    await render({ step: 1 });
    const wheel = sliders()[1];
    turn(wheel, "End");          // σ = 2.0 exactly: the coarsest detent
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // half the check
    expect(wheel.getAttribute("aria-valuenow")).toBe("2");
    expect(sliders()[2].getAttribute("aria-valuetext")).toBe("centre 1.0, spread 2.00"); // the star follows
    turn(wheel, "Home");         // σ = 0.4 exactly: the finest detent
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.4");
    expect(sliders()[2].getAttribute("aria-valuetext")).toBe("centre 1.0, spread 0.40");
  });

  it("the map star drives the carriage — one press is 9.6 px, a quarter of the way", async () => {
    await render({ step: 2 });
    const star = sliders()[2];
    turn(star, "ArrowLeft");     // μ 1 → 0.6: off the carve (a real drag or the pump answers step 3)
    expect(star.getAttribute("aria-valuenow")).toBe("46");
    expect(star.getAttribute("aria-valuetext")).toBe("centre 0.6, spread 0.70");
    expect(sliders()[0].getAttribute("aria-valuenow")).toBe("46");   // the carriage mirrors
    expect(sliders()[0].getAttribute("aria-valuetext")).toBe("centre 0.6");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("step 4 runs on the keyboard alone: lever, one star press, End on the wheel", async () => {
    await render({ step: 3 });
    const group = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]');
    expect(group).not.toBeNull();
    turn(group!, "ArrowRight");  // the stray sack joins the day
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // nothing has moved yet
    turn(sliders()[2], "ArrowRight"); // μ 1 → 1.4, past the midpoint 1.0963
    turn(sliders()[1], "End");        // σ → 2.0, past the midpoint 0.8066
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
