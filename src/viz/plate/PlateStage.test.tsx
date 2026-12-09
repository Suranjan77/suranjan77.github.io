// @vitest-environment jsdom
/**
 * PlateStage — mounting one copperplate plate in React.
 *
 * The stub mount only calls `host.ready()` (and, where a test needs it, registers
 * an `onStep` callback). Everything else — the sheet, the pull, the `sheet.hook`
 * ↔ `onStep` wiring and the labelled canvas — is PlateStage's own, so these
 * assertions pin the wiring, not the scene.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import PlateStage, { type PlateMount, type PlateHost } from "./PlateStage";

// PlateStage navigates client-side like DivineCanvas does; the test never does.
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

interface Sketch { ready?: boolean; set(p: number): void; readonly p: number }

describe("PlateStage", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let markReady: () => void;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    // jsdom has no matchMedia, no document.fonts and no 2D context — the sheet uses all three.
    window.matchMedia = vi.fn((query: string) => ({ matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => stubContext());
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    markReady = vi.fn<() => void>();
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    delete (window as unknown as { sketch?: Sketch }).sketch;
    vi.restoreAllMocks();
  });

  async function render(mount: PlateMount, label: string, lesson?: Partial<LessonContextValue>) {
    const value: LessonContextValue = { slug: "plate-test", step: 0, stepCount: 6, setStep: () => {}, markReady, report: () => {}, ...lesson };
    await act(async () => {
      root.render(
        <LessonContext.Provider value={value}>
          <PlateStage mount={mount} label={label} />
        </LessonContext.Provider>,
      );
    });
  }

  it("marks the stage ready when the mount has cut its plate", async () => {
    await render((host) => { host.ready(); }, "The cube turns inside-out");
    expect(markReady).toHaveBeenCalled();
  });

  it("reports the pull's state to the lesson as a step index (0.5 of 6 steps → 3)", async () => {
    const onStep = vi.fn();
    await render((host) => { host.onStep(onStep); host.ready(); }, "The cube turns inside-out");
    act(() => { (window as unknown as { sketch: Sketch }).sketch.set(0.5); });
    // The conversion is pinned: Math.round(0.5 × (6 − 1)) = Math.round(2.5) = 3.
    expect(onStep).toHaveBeenLastCalledWith(3);
  });

  it("labels the ink canvas as a slider carrying the plate's name", async () => {
    await render((host) => { host.ready(); }, "The cube turns inside-out");
    const ink = document.getElementById("ink");
    expect(ink?.getAttribute("role")).toBe("slider");
    expect(ink?.getAttribute("aria-label")).toBe("The cube turns inside-out");
  });

  it("operates the pull from the keyboard, with full parity (arrows step 0.04)", async () => {
    let host: PlateHost | undefined;
    const onStep = vi.fn();
    await render((h) => { host = h; h.onStep(onStep); h.ready(); }, "The cube turns inside-out");
    document.getElementById("ink")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    // Parity lives in the pull's own space: one arrow steps the pull 0.04.
    expect(host!.pull.target).toBeCloseTo(0.04, 10);
    // The lesson sees the converted index: Math.round(0.04 × 5) = 0.
    expect(onStep).toHaveBeenLastCalledWith(0);
  });

  it("moves the pull to the lesson's step: setStep(3) on a 6-step lesson parks the pull at 3/5", async () => {
    let host: PlateHost | undefined;
    await render((h) => { host = h; h.ready(); }, "The cube turns inside-out");
    act(() => { host!.setStep(3); });
    // The index is converted to a pull state before the pull ever sees it: 3/5.
    expect((window as unknown as { sketch: Sketch }).sketch.p).toBeCloseTo(0.6, 10);
  });

  it("stops the frame loop on unmount — SPA navigation leaves no orphaned 60fps cycle", async () => {
    let pending: FrameRequestCallback | null = null;
    let lastCb: FrameRequestCallback | null = null;
    let handle = 0;
    const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      lastCb = pending = cb;
      return ++handle;
    });
    const caf = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => { pending = null; });
    await render((host) => { host.ready(); }, "The cube turns inside-out");
    expect(pending).not.toBeNull(); // the loop is alive, waiting for its next frame
    act(() => { root.unmount(); });
    expect(caf).toHaveBeenCalledTimes(1); // stop() cancelled the pending frame
    expect(pending).toBeNull();
    const calls = raf.mock.calls.length;
    act(() => { lastCb?.(performance.now()); }); // a stale callback fires late anyway
    expect(raf.mock.calls.length).toBe(calls); // …and reschedules nothing: the loop is dead
  });
});