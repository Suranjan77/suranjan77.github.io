// @vitest-environment jsdom
/**
 * EntropyScene — the frame's wiring, not its pictures: the ten sack sliders and their tab
 * order, the two-press met-flip on a belief sack, the arrival contract, the caption's
 * place. The sacks, walls, slates and wheel are pinned by their own cards.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import EntropyScene from "./Scene";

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

describe("EntropyScene", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<LessonContextValue["report"]>>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // Only reduced motion matches: the springs are skipped, so the sacks' aria values
    // follow the keys without waiting for the frame loop.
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

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({ slug: "entropy-cross-entropy-kl", step: 0, stepCount: 4, setStep: () => {}, markReady: () => {}, report, ...over });
  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <EntropyScene />
        </LessonContext.Provider>,
      );
    });
  }

  // The overlay's sliders, in tab order: the truth row, then the belief row.
  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const turn = (el: HTMLElement, key: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  };

  it("the ten sacks are the overlay's sliders, truth row first", async () => {
    await render();
    const sacks = sliders();
    expect(sacks).toHaveLength(11); // ten sacks, then the transfer wheel (p67)
    expect(sacks[0].getAttribute("aria-label")).toBe("wheat, truth");
    expect(sacks[0].getAttribute("aria-roledescription")).toBe("2D handle");
    expect(sacks[5].getAttribute("aria-label")).toBe("wheat, belief");
    // Printer-verified round trips at the init places: the start rows read back whole.
    expect(sacks.slice(0, 10).map((s) => s.getAttribute("aria-valuetext"))).toEqual([
      "wheat, truth: 45 per cent",
      "barley, truth: 25 per cent",
      "oats, truth: 20 per cent",
      "rye, truth: 7 per cent",
      "beans, truth: 3 per cent",
      "wheat, belief: 50 per cent",
      "barley, belief: 20 per cent",
      "oats, belief: 15 per cent",
      "rye, belief: 10 per cent",
      "beans, belief: 5 per cent",
    ]);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("a belief sack needs two presses before step one is met", async () => {
    await render();
    const barley = sliders()[6];
    // One fine press is 4% of the 150 px band = 6 px ≈ 4.0 points of share — under MOVED's
    // five points, so the step is not met by a nudge.
    turn(barley, "ArrowUp");
    expect(barley.getAttribute("aria-valuetext")).toBe("barley, belief: 24 per cent");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    // The second press carries it 8.0 points from where it stood — met.
    turn(barley, "ArrowUp");
    expect(barley.getAttribute("aria-valuetext")).toBe("barley, belief: 28 per cent");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    // The x-lock holds: the handle never leaves its column (valuenow stays 50).
    expect(barley.getAttribute("aria-valuenow")).toBe("50");
  });

  it("the wheel is the eleventh slider, after the belief row", async () => {
    await render();
    const wheel = sliders()[10];
    expect(wheel.getAttribute("role")).toBe("slider");
    expect(wheel.getAttribute("aria-label")).toBe("pour the truth into the belief");
    expect(wheel.getAttribute("aria-valuemin")).toBe("0");
    expect(wheel.getAttribute("aria-valuemax")).toBe("1");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0");
    expect(wheel.getAttribute("aria-valuetext")).toBe("0 per cent poured");
  });

  it("End pours the truth into the belief whole — and step zero stays unmet", async () => {
    await render();
    // End turns the dial to its stop. Under the reduced-motion mock the spring is skipped, so
    // cur lands at 1 inside this dispatch, and the rising crossing of 0.99 fires the pour
    // synchronously — no animation window a test would have to wait through.
    turn(sliders()[10], "End");
    // The truth row landed in the belief row whole: the five belief valuetexts read the
    // truth row's shares back (the same printer-verified round trips as the first test).
    expect(sliders().slice(5, 10).map((s) => s.getAttribute("aria-valuetext"))).toEqual([
      "wheat, belief: 45 per cent",
      "barley, belief: 25 per cent",
      "oats, belief: 20 per cent",
      "rye, belief: 7 per cent",
      "beans, belief: 3 per cent",
    ]);
    // The wheel springs home inside the pour; its own text returns to zero.
    expect(sliders()[10].getAttribute("aria-valuetext")).toBe("0 per cent poured");
    // The guard holds: step zero's gate is qMoved — a hand on the belief row — and the pour
    // raises no drag fact, so the step stays unmet even with the rows identical.
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("step four arrives with the wheat sack brim-full and the gap already shut", async () => {
    await render();
    turn(sliders()[0], "ArrowDown"); // a hand on the truth row — must not survive the arrival
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    await render({ step: 3 });
    // The brim is the band's top: share 0.996, printed honestly with the floor behind it.
    expect(sliders()[0].getAttribute("aria-valuetext")).toBe("wheat, truth: 99.6 per cent");
    // q keeps whatever the reader left — untouched by the arrival.
    expect(sliders()[6].getAttribute("aria-valuetext")).toBe("barley, belief: 20 per cent");
    // Brim-full truth over Q50 pays a collapse diff of 0.0087 bits — inside 0.1 — so the
    // step's own state fact holds the moment the plate lands on it.
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("the caption sits under the chalk slats, right-aligned at the scene's place", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    const wheat = sliders()[0]; // its proxy sits at the init place (300, 746.57)
    // Both are placed from the world through one fit; the offsets cancel in the
    // differences. World dx is 1380 − 300, dy is 1000 − 746.57.
    const scale = (parseFloat(cap.style.left) - parseFloat(wheat.style.left)) / (1380 - 300);
    expect(parseFloat(cap.style.top) - parseFloat(wheat.style.top)).toBeCloseTo((1000 - 746.57) * scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(460 * scale, 3);
    expect(cap.style.textAlign).toBe("right");
  });
});
