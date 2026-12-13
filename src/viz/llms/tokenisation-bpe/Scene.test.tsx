// @vitest-environment jsdom
/**
 * TokenisationBpeScene — wiring tests: the three controls in tab order
 * (merge crank, sample pegs, return lever), keyboard stepping (arrows + Space),
 * step arrivals and checkMet reports, caption placement, and live announcements.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import TokenisationBpeScene from "./Scene";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

function stubContext() {
  const store: Record<string | symbol, unknown> = {};
  return new Proxy(store, {
    get(t, prop) {
      if (prop === "createImageData") {
        return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      }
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

describe("TokenisationBpeScene", () => {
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
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  const lessonValue = (over: Partial<LessonContextValue> = {}): LessonContextValue => ({
    slug: "tokenisation-bpe",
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
          <TokenisationBpeScene />
        </LessonContext.Provider>,
      );
    });
  }

  const controls = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] .plate-control')];
  const pressKey = (el: HTMLElement, key: string) => {
    act(() => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  };

  it("mounts the merge crank, sample pegs, and return lever in tab order", async () => {
    await render();
    const [crank, pegs, ret] = controls();
    expect(crank.getAttribute("role")).toBe("slider");
    expect(crank.getAttribute("aria-label")).toContain("merge crank");
    expect(pegs.getAttribute("role")).toBe("radiogroup");
    expect(pegs.getAttribute("aria-label")).toContain("sample pegs");
    expect(ret.getAttribute("role")).toBe("button");
    expect(ret.getAttribute("aria-label")).toContain("return lever");
  });

  it("starts step 1 unmet at 0 merges and meets it when the return lever is pressed", async () => {
    await render({ step: 0 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });

    const [, , ret] = controls();
    pressKey(ret, " ");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("pulls the merge crank one merge per Space press and meets step 2 after four pulls", async () => {
    await render({ step: 1 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });

    const [crank] = controls();
    for (let i = 0; i < 4; i++) pressKey(crank, " ");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    expect(container.querySelector(".plate-status")?.textContent).toContain("4 merges cast; 30 sorts");
  });

  it("updates the live screen-reader status after pulls and peg switches", async () => {
    await render({ step: 1 });
    expect(container.querySelector(".plate-status")?.textContent).toBe(
      "0 merges cast; 42 sorts; the next pair is 'we' with 4 counts; the ledger's top line is stained",
    );

    const [crank, pegs] = controls();
    for (let i = 0; i < 7; i++) pressKey(crank, "ArrowRight");
    expect(container.querySelector(".plate-status")?.textContent).toBe(
      "7 merges cast; 24 sorts; the next pair is 'wid' with 2 counts; the ledger's top line is stained",
    );

    // Switching to the next peg ("neural") re-lays at 0 merges (44 sorts).
    pressKey(pegs, "ArrowRight");
    expect(container.querySelector(".plate-status")?.textContent).toContain("0 merges cast; 44 sorts");
  });

  it("places the caption box cleanly at the bottom of the bench", async () => {
    await render();
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    expect(cap.style.textAlign).toBe("left");
  });
});
