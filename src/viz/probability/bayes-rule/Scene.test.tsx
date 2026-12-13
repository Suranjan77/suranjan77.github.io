// @vitest-environment jsdom
/**
 * BayesScene — the frame's wiring, not its pictures: the two proxies and their tab
 * order, the wheel's keys, the step rules, the caption's place, the step report,
 * and the tally board's live announcements.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import BayesScene from "./Scene";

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

describe("BayesScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<LessonContextValue["report"]>>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the wheel's spring is skipped, so its
    // aria-valuenow follows the keys without waiting for the frame loop.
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

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "bayes-rule", step: 0, stepCount: 6, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <BayesScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: the wheel, then the sieve.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("the wheel and the sieve are the overlay's two sliders, the wheel first", async () => {
    await render();
    const [wheel, sieve] = sliders();
    expect(wheel.getAttribute("aria-label")).toBe("how common the sickness is, 1 in 100 households to 40 in 100");
    expect(wheel.getAttribute("aria-valuemin")).toBe("0.005");
    expect(wheel.getAttribute("aria-valuemax")).toBe("0.4");
    expect(sieve.getAttribute("aria-label")).toBe("shake the sieve to run the test over the town");
    expect(sieve.getAttribute("aria-roledescription")).toBe("press and hold");
    expect(sieve.getAttribute("aria-valuemin")).toBe("0");
    expect(sieve.getAttribute("aria-valuemax")).toBe("100");
  });

  it("an arrow key turns the wheel one step of its travel, from its start value", async () => {
    await render();
    const wheel = sliders()[0];
    // One step is (0.4 − 0.005) / 25 = 0.0158. From the start value 0.01 the wheel
    // lands on 0.0258, which reads as 0.03 — the 0.01 is what proves the step's write.
    turn(wheel, "ArrowRight");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.03");
  });

  it("Enter on the sieve is kept, as Space is", async () => {
    await render();
    const sieve = sliders()[1];
    const down = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    const up = new KeyboardEvent("keyup", { key: "Enter", bubbles: true, cancelable: true });
    act(() => { sieve.dispatchEvent(down); sieve.dispatchEvent(up); });
    expect(down.defaultPrevented).toBe(true);
    expect(up.defaultPrevented).toBe(true);
  });

  it("the wheel keeps the reader's value across steps, and step six lays it at 1 in 100", async () => {
    await render();
    const wheel = sliders()[0];
    turn(wheel, "ArrowRight");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.03");
    await render({ step: 3 });
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.03"); // kept, not rewritten
    await render({ step: 5 });
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.01"); // "back at 1%"
  });

  it("the caption sits under the town plan, at the scene's place", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    const sieve = sliders()[1]; // its proxy sits exactly at the hold's point (1595, 545)
    // Both are placed from the world through one fit. The differences pin the box:
    // x from 140 to 1595, y from 545 to 995, width 1190.
    const scale = (parseFloat(sieve.style.left) - parseFloat(cap.style.left)) / 1455;
    expect(parseFloat(cap.style.top) - parseFloat(sieve.style.top)).toBeCloseTo(450 * scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(1190 * scale, 3);
    expect(cap.style.textAlign).toBe("left");
  });

  it("the scene reports the step's check to the lesson", async () => {
    await render();
    // Step one wants the wheel at 1 in 100 — where it starts, at rest.
    expect(report).toHaveBeenCalledWith({ met: true, notes: [] });
  });

  it("every step arrival rebuilds the town and reports the step's gate", async () => {
    await render(); // step one: the wheel stands at 1 in 100 — its gate is met
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    for (let step = 1; step <= 5; step++) await render({ step });
    // Steps two to six lay the model's own deterministic towns and the empty cart
    // plan; with nothing seen yet, each of their gates is closed. Every arrival
    // rebuilt the whole ink on the way — the walk itself is the assertion.
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("turning the wheel at a fresh step re-lays the town and reports the new reading", async () => {
    await render();
    const wheel = sliders()[0];
    turn(wheel, "ArrowRight"); // 0.01 → 0.0258: the town re-lays at the fresh rate…
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // …and step one's gate closes
    turn(wheel, "ArrowLeft"); // back to 0.01 — the gate opens again
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("a step's arrival lands its town's own counts — the sifted cart opens at once", async () => {
    // Step three (index 2): the ill-done town holds nine in the cart and nothing more —
    // the well figures only join when the reader shakes, so the gate stays closed.
    await render({ step: 2 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    // Step four (index 3): the sifted town holds all fifty-nine — settled and full on
    // arrival, so a deep link lands with the gate already open.
    await render({ step: 3 });
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    // Step six (index 5): the cart's counts stay where the arrival left them — empty —
    // until the second test is shaken through.
    await render({ step: 5 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("turning the wheel to a commoner illness opens step five", async () => {
    await render({ step: 4 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // 1 in 100 is not common
    const wheel = sliders()[0];
    // Thirteen turns of one step each carry the wheel from 0.01 past 0.2 — the gate.
    for (let i = 0; i < 13; i++) turn(wheel, "ArrowRight");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("the tally board is announced as its counts grow", async () => {
    // Step two (index 1): a fresh town's arrival lands nobody — the board stands blank,
    // and its figures speak only as the reader shakes.
    await render({ step: 1 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("");
    // Step three (index 2): the ill-done town holds its nine — the count line speaks.
    await render({ step: 2 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("ill 9 · well 0 · in the cart 9");
    // Step four (index 3): the sifted town holds all fifty-nine — the lesson's own ratio,
    // on arrival alone.
    await render({ step: 3 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("9 of 59 — about 1 in 7");
    // Step six (index 5): the cart's counts are left behind; the board waits blank until
    // the second test is shaken through. Its strings are draw-tally.test.ts's job.
    await render({ step: 5 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("");
  });
});
