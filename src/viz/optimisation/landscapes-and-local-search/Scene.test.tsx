// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import LocalSearchScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData")
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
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

describe("LocalSearchScene frame", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn<NonNullable<LessonContextValue["report"]>>>;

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
    report = vi.fn();
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
  });

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({
    slug: "landscapes-and-local-search",
    step: 0,
    stepCount: 2,
    setStep: () => {},
    markReady: () => {},
    report,
    ...over,
  });

  async function render(over: Partial<LessonContextValue> = {}) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(over)}>
          <LocalSearchScene />
        </LessonContext.Provider>,
      );
    });
  }

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const radios = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
  const key = (el: HTMLElement, k: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); });
  };

  it("mounts three controls in tab order at step 1 arrival state", async () => {
    await render({ step: 0 });
    const s = sliders();
    expect(s).toHaveLength(2);
    expect(s[0].getAttribute("aria-label")).toBe("number of expeditions");
    expect(s[0].getAttribute("aria-valuenow")).toBe("0");
    expect(s[1].getAttribute("aria-label")).toBe("send expeditions");
    expect(s[1].getAttribute("aria-valuenow")).toBe("0");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["feeling walk", "blind walk"]);
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("passes step 1 when the single climber is sent via keyboard", async () => {
    await render({ step: 0 });
    key(sliders()[1], "End");
    expect(sliders()[1].getAttribute("aria-valuenow")).toBe("100");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("passes step 2 when expeditions are raised to 8 on the feeling walk", async () => {
    await render({ step: 1 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    key(sliders()[0], "End");
    expect(sliders()[0].getAttribute("aria-valuenow")).toBe("100");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("toggles between feeling walk and blind walk via the mode radiogroup", async () => {
    await render({ step: 1 });
    const group = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]')!;
    key(sliders()[0], "End");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    key(group, "ArrowRight");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });
});
