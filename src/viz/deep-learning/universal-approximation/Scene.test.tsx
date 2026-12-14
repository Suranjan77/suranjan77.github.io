// @vitest-environment jsdom
/**
 * UniversalApproximationScene — verifies control tab order, kink sliding,
 * add-a-hinge crank, 200-steps lever, target stamp choice, step checks,
 * and plain screen-reader announcements.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import UniversalApproximationScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === "measureText") return () => ({ width: 10 });
      if (prop === "createPattern") return () => ({});
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, value) { t[prop] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
}

describe("UniversalApproximationScene", () => {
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
      moveTo() { /* stub */ }
      lineTo() { /* stub */ }
      closePath() { /* stub */ }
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

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({
    slug: "universal-approximation",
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
          <UniversalApproximationScene />
        </LessonContext.Provider>,
      );
    });
  }

  const activeControls = () =>
    [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] .plate-control')].filter(
      (el) => !el.hidden && el.getAttribute("tabindex") === "0",
    );

  const pressKey = (el: HTMLElement, key: string, shiftKey = false) => {
    act(() => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
    });
  };

  it("places active kink handles, crank, lever, and target choice in tab order", async () => {
    await render({ step: 0 });
    const ctrls = activeControls();
    expect(ctrls).toHaveLength(4); // 1 kink + crank + lever + target choice
    expect(ctrls[0].getAttribute("role")).toBe("slider");
    expect(ctrls[0].getAttribute("aria-label")).toBe("hinge 1 of 1");
    expect(ctrls[1].getAttribute("role")).toBe("button");
    expect(ctrls[1].getAttribute("aria-label")).toContain("add a hinge");
    expect(ctrls[2].getAttribute("role")).toBe("button");
    expect(ctrls[2].getAttribute("aria-label")).toContain("200-steps lever");
    expect(ctrls[3].getAttribute("role")).toBe("radiogroup");
  });

  it("step 1: starts unmet and opens when the single kink slides into the main turn", async () => {
    await render({ step: 0 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const kink = activeControls()[0];
    for (let i = 0; i < 4; i++) pressKey(kink, "ArrowRight", true);
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("step 2: pressing the add-a-hinge crank three times adds three slats and opens the gate", async () => {
    await render({ step: 1 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const crank = activeControls()[1];
    pressKey(crank, "Enter");
    pressKey(crank, "Enter");
    pressKey(crank, "Enter");
    const sliders = activeControls().filter((el) => el.getAttribute("role") === "slider");
    expect(sliders).toHaveLength(4);
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("step 3: dragging a kink under the wave trough opens the gate", async () => {
    await render({ step: 2 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    // Second kink starts at -2.25; shifting right moves it into [-1.75, -1.05]
    const secondKink = activeControls()[1];
    pressKey(secondKink, "ArrowRight", true);
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("step 4: pulling the 200-steps lever lowers the largest gap and opens the gate", async () => {
    await render({ step: 3 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const lever = activeControls().find((el) => el.getAttribute("aria-label")?.includes("200-steps"))!;
    pressKey(lever, "Enter");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
  });

  it("step 5: cranking hinges and pulling the lever on the step target opens the gate", async () => {
    await render({ step: 4 });
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: false }));
    const crank = activeControls().find((el) => el.getAttribute("aria-label")?.includes("add a hinge"))!;
    const lever = activeControls().find((el) => el.getAttribute("aria-label")?.includes("200-steps"))!;
    pressKey(crank, "Enter");
    pressKey(crank, "Enter");
    pressKey(crank, "Enter");
    pressKey(lever, "Enter");
    expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ met: true }));
    const summary = container.querySelector(".plate-ledger")?.textContent ?? "";
    expect(summary).toContain("7 hinges fitted");
    expect(summary).not.toMatch(/plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });
});
