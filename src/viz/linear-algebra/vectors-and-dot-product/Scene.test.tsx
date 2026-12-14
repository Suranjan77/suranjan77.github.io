// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import VectorsScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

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

describe("VectorsScene frame", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<LessonContextValue["report"]>>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.matchMedia = vi.fn((q: string) => ({ matches: q === "(prefers-reduced-motion: reduce)", media: q, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
    (globalThis as { Path2D?: unknown }).Path2D = class { moveTo() {} lineTo() {} closePath() {} };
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

  const renderAt = async (step = 0) => {
    const value: LessonContextValue = { slug: "vectors-and-dot-product", step, stepCount: 6, setStep: () => {}, markReady: () => {}, report };
    await act(async () => { root.render(<LessonContext.Provider value={value}><VectorsScene /></LessonContext.Provider>); });
  };

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const radios = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
  const press = (el: HTMLElement, key: string, shiftKey = false) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true })); });
  };

  it("mounts three controls in tab order (rod a, query dial, mode toggle) without host.pull", async () => {
    await renderAt(0);
    const s = sliders();
    expect(s).toHaveLength(2);
    expect(s[0].getAttribute("aria-label")).toBe("rod a on the sundial");
    expect(s[1].getAttribute("aria-label")).toBe("query rod on the word-rose");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["by reach", "by direction"]);
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
  });

  it("step 4: two Shift+ArrowUp presses double rod a from 1.0 to 2.0", async () => {
    await renderAt(3);
    const rodA = sliders()[0];
    press(rodA, "ArrowUp", true);
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    press(rodA, "ArrowUp", true);
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("step 5 and step 6: turning query with ArrowLeft changes leader and finds a direction disagreement", async () => {
    await renderAt(4);
    const query = sliders()[1];
    press(query, "ArrowLeft");
    press(query, "ArrowLeft"); // 120 -> 110: chord -> arch
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));

    await renderAt(5);
    const query6 = sliders()[1];
    for (let k = 0; k < 4; k++) press(query6, "ArrowLeft"); // 120 -> 100
    const group = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]')!;
    press(group, " ");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });
});
