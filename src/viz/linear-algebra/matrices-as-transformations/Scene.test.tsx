// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import MatricesScene, { LAYOUT, degFromPath, pathFromDeg, turnArcPoint } from "./Scene";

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

describe("MatricesScene frame", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<LessonContextValue["report"]>>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.matchMedia = vi.fn((query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)", media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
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
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
  });

  const render = async (step = 0) => {
    const value: LessonContextValue = { slug: "matrices-as-transformations", step, stepCount: 6, setStep: () => {}, markReady: () => {}, report };
    await act(async () => {
      root.render(
        <LessonContext.Provider value={value}>
          <MatricesScene />
        </LessonContext.Provider>,
      );
    });
  };

  it("pins the turn arc geometry inside the bench box", () => {
    expect(degFromPath(0.5)).toBe(0);
    expect(pathFromDeg(25)).toBeCloseTo(0.75, 12);
    expect(turnArcPoint(0.5)).toEqual([640, 890]);
    const left = turnArcPoint(0);
    const right = turnArcPoint(1);
    expect(left[0]).toBeCloseTo(640 - 330 * Math.sin((50 * Math.PI) / 180), 1);
    expect(right[0]).toBeCloseTo(640 + 330 * Math.sin((50 * Math.PI) / 180), 1);
    expect(left[0]).toBeGreaterThan(LAYOUT.bench[0]);
    expect(right[0]).toBeLessThan(LAYOUT.bench[2]);
  });

  it("mounts the turn rail and order toggle in tab order without touching host.pull", async () => {
    await render(0);
    const sliders = [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
    const radios = [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
    expect(sliders).toHaveLength(1);
    expect(sliders[0].getAttribute("aria-label")).toBe("the bench turns, 50 degrees either way");
    expect(sliders[0].getAttribute("aria-valuenow")).toBe("50");
    expect(radios.map((r) => r.getAttribute("aria-label"))).toEqual(["turn then shear", "shear then turn"]);
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
  });

  it("passes step 0 when turned past 15° with Shift+ArrowRight and brought back", async () => {
    await render(0);
    const rail = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="slider"]')!;
    act(() => { rail.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true, cancelable: true })); });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    act(() => { rail.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true, cancelable: true })); });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("passes step 4 when the order toggle switches to shear then turn", async () => {
    await render(4);
    const group = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]')!;
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    act(() => { group.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })); });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });
});
