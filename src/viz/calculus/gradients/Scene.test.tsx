// @vitest-environment jsdom
/**
 * GradientsScene — the frame's wiring, not its pictures: the two proxies and their tab
 * order, the pin's walk and the arm's swings, the every-arrival rewrite, the caption's
 * place, the strips' live voice, the ledger guard, and the step report.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import GradientsScene from "./Scene";

// PlateStage navigates client-side; the test never does.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

/** jsdom ships no 2D canvas context; the sheet needs one, so hand it a no-op context. */
function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop === "getTransform") return () => ({ inverse: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) });
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) { t[prop] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
}

describe("GradientsScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<LessonContextValue["report"]>>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the pin's and arm's springs are skipped, so their
    // aria values follow the keys without waiting for the frame loop.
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

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "gradients", step: 0, stepCount: 5, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <GradientsScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: the pin, then the arm.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("the pin and the arm are the overlay's two sliders, the pin first", async () => {
    await render();
    const [pin, arm] = sliders();
    expect(pin.getAttribute("aria-label")).toBe("the walker's pin on the survey map");
    expect(pin.getAttribute("aria-roledescription")).toBe("2D handle");
    expect(arm.getAttribute("aria-label")).toBe("the sighting arm round the pin");
    expect(arm.getAttribute("aria-valuemin")).toBe("-180");
    expect(arm.getAttribute("aria-valuemax")).toBe("180");
    // The screen-reader phrasings, at step one's own start: the shoulder (−1, −0.8),
    // where ∇f = [0, −1.08] — steepness 1.08, and the arm due east climbs 0.00.
    expect(pin.getAttribute("aria-valuetext")).toBe("the pin: -100 east, -80 north; steepness 1.08");
    expect(arm.getAttribute("aria-valuetext")).toBe("the sighting arm: 0 degrees; the climb along it is 0.00");
  });

  it("step one reports only once the pin has risen east and north", async () => {
    await render();
    // At the shoulder, unwalked: no.
    expect(report).toHaveBeenCalledWith({ met: false, notes: [] });
    const pin = sliders()[0];
    // One fine press is 4% of the range ≈ 0.176 math units — under C2's WALK of 0.2.
    turn(pin, "ArrowRight");
    turn(pin, "ArrowUp");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    // The second press on each axis carries it past 0.2 — met.
    turn(pin, "ArrowRight");
    turn(pin, "ArrowUp");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("the arm swings in 2° steps, and the brackets swing it too", async () => {
    await render();
    const arm = sliders()[1];
    turn(arm, "ArrowRight");
    expect(arm.getAttribute("aria-valuenow")).toBe("2");
    const close = new KeyboardEvent("keydown", { key: "]", bubbles: true, cancelable: true });
    const open = new KeyboardEvent("keydown", { key: "[", bubbles: true, cancelable: true });
    act(() => { arm.dispatchEvent(close); });
    expect(close.defaultPrevented).toBe(true);
    expect(arm.getAttribute("aria-valuenow")).toBe("4");
    act(() => { arm.dispatchEvent(open); });
    expect(open.defaultPrevented).toBe(true);
    expect(arm.getAttribute("aria-valuenow")).toBe("2");
  });

  it("every arrival rewrites the pin and the arm from its own start", async () => {
    await render();
    const [pin, arm] = sliders();
    turn(arm, "ArrowRight");
    expect(arm.getAttribute("aria-valuenow")).toBe("2");
    await render({ step: 2 });
    // C2's step-3 start stands exactly on height 2 at (0, −1), where ∇f = [3, 0]:
    // steepness 3.00 — and the arm is rewritten to due east, not kept at 2°.
    expect(pin.getAttribute("aria-valuetext")).toBe("the pin: 0 east, -100 north; steepness 3.00");
    expect(arm.getAttribute("aria-valuenow")).toBe("0");
  });

  it("the caption sits under the strips, at the scene's place", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    const pin = sliders()[0]; // its proxy sits exactly at step one's start on the sheet
    const s = 710 / 2.9;      // the frame's scale: world (680 − s, 505 + 0.8·s) ↔ cap (140, 1000)
    // Both are placed from the world through one fit; the offsets cancel in the
    // differences. World dx is 140 − (680 − s), dy is 1000 − (505 + 0.8·s).
    const scale = (parseFloat(cap.style.left) - parseFloat(pin.style.left)) / (140 - (680 - s));
    expect(parseFloat(cap.style.top) - parseFloat(pin.style.top)).toBeCloseTo((1000 - (505 + 0.8 * s)) * scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(1080 * scale, 3);
    expect(cap.style.textAlign).toBe("left");
  });

  it("the strips speak the two partials from their own place under the map", async () => {
    await render();
    const live = document.querySelector<HTMLElement>('[data-layer="overlay"] .plate-strips')!;
    expect(live.getAttribute("aria-live")).toBe("polite");
    // At step one's shoulder (−1, −0.8), ∇f = [0, −1.08]: the east cut runs flat there and
    // the north cut falls at 1.08 — C1's model, spoken.
    expect(live.textContent).toBe("east-west cut: slope 0.00 at the pin; north-south cut: slope -1.08 at the pin");
  });

  it("an arrival rewrites the strips' words; an arm swing does not", async () => {
    await render();
    await render({ step: 2 });
    // One voice, mounted once — arrivals speak through it, they do not add to it.
    expect(document.querySelectorAll(".plate-strips")).toHaveLength(1);
    const live = document.querySelector<HTMLElement>('[data-layer="overlay"] .plate-strips')!;
    // C2's step-3 start stands at (0, −1), where ∇f = [3, 0].
    expect(live.textContent).toBe("east-west cut: slope 3.00 at the pin; north-south cut: slope 0.00 at the pin");
    turn(sliders()[1], "ArrowRight"); // a swing leaves the pin still — nothing new is said
    expect(live.textContent).toBe("east-west cut: slope 3.00 at the pin; north-south cut: slope 0.00 at the pin");
  });

  it("the ledger adds no voice of its own — C4's two valuetexts are its whole speech", async () => {
    await render();
    turn(sliders()[1], "ArrowRight"); // a swing recuts the ledger behind the scenes, saying nothing aloud
    expect(document.querySelectorAll('[role="slider"]')).toHaveLength(2); // still C4's two controls
    expect(document.querySelector('[class*="ledger"]')).toBeNull();      // no region or figure node of its own
  });
});
