// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import RegressionScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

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
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe("RegressionScene", () => {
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
    slug: "regression",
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
          <RegressionScene />
        </LessonContext.Provider>,
      );
    });
  }

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const button = (label: string) =>
    document.querySelector<HTMLButtonElement>(`[data-layer="overlay"] button[aria-label="${label}"]`)!;

  it("registers the four 2D handles in tab order: knob, knob, outlier, arrow tip", async () => {
    await render();
    expect(sliders().map((el) => el.getAttribute("aria-label"))).toEqual([
      "left straightedge knob",
      "right straightedge knob",
      "the far round",
      "weight arrow tip",
    ]);
  });

  it("reports met: false on arrival at every step", async () => {
    for (let step = 0; step < 5; step++) {
      await render({ step });
      expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    }
  });

  it("opens step 2 after pressing Step downhill twice and Least squares", async () => {
    await render({ step: 1 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));

    act(() => {
      button("Step downhill").click();
      button("Step downhill").click();
      button("Least squares").click();
    });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("opens step 5 after pressing shelf Step downhill and Best fit", async () => {
    await render({ step: 4 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));

    act(() => {
      button("Step downhill on the shelf").click();
      button("Best fit").click();
    });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("leaves the caption in the footer band and announces live readouts", async () => {
    await render({ step: 0 });
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    expect(cap.style.left).toBe("");
    const live = container.querySelector(".regression-readout");
    expect(live?.textContent).toContain("Weighing pan");
  });
});
