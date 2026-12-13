// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import LlnCltScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData")
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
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

describe("LlnCltScene frame", () => {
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
    slug: "lln-and-clt",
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
          <LlnCltScene />
        </LessonContext.Provider>,
      );
    });
  }

  const slider = () => document.querySelector<HTMLElement>('[data-layer="overlay"] [role="slider"]')!;
  const group = () => document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]')!;
  const radios = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
  const press = (el: HTMLElement | Window, key: string) => {
    act(() => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  };

  it("mounts crank and grain shelf in tab order with expected aria labels", async () => {
    await render({ step: 0 });
    expect(slider().getAttribute("aria-label")).toBe("scoops per sack: 1, 2, 5 or 30");
    expect(slider().getAttribute("aria-valuetext")).toBe("1 scoop per sack");
    expect(group().getAttribute("aria-label")).toBe("grain in the bin");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual([
      "Exponential",
      "Two kinds",
      "Level",
      "Spike",
    ]);
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("turns the crank through 1, 2, 5, 30 scoops with arrow keys", async () => {
    await render({ step: 1 });
    expect(slider().getAttribute("aria-valuetext")).toBe("1 scoop per sack");
    press(slider(), "ArrowRight");
    expect(slider().getAttribute("aria-valuetext")).toBe("2 scoops per sack");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    press(slider(), "ArrowRight");
    expect(slider().getAttribute("aria-valuetext")).toBe("5 scoops per sack");
    press(slider(), "End");
    expect(slider().getAttribute("aria-valuetext")).toBe("30 scoops per sack");
  });

  it("locks grain to Exponential on steps 1–5", async () => {
    await render({ step: 3 });
    press(group(), "ArrowRight");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false", "false", "false"]);
    press(document.body, "]");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false", "false", "false"]);
  });

  it("unlocks grain swapping on step 6 via radiogroup or bracket keys", async () => {
    await render({ step: 5 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    press(document.body, "]");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false", "false"]);
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
