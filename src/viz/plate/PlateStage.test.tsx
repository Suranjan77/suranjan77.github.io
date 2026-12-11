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
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import type { LessonStep } from "@/content/curriculum";
import PlateStage, { type PlateMount, type PlateHost } from "./PlateStage";
import { createPathHandle } from "./controls/index.js";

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

  const lessonValue = (lesson?: Partial<LessonContextValue>): LessonContextValue => ({ slug: "plate-test", step: 0, stepCount: 6, setStep: () => {}, markReady, report: () => {}, ...lesson });
  async function render(mount: PlateMount, label: string, lesson?: Partial<LessonContextValue>, props?: { steps?: LessonStep[] }) {
    await act(async () => {
      root.render(
        <LessonContext.Provider value={lessonValue(lesson)}>
          <PlateStage mount={mount} label={label} {...props} />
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
    await render((host) => { host.onStep(onStep); host.pull.onChange(() => {}); host.ready(); }, "The cube turns inside-out");
    act(() => { (window as unknown as { sketch: Sketch }).sketch.set(0.5); });
    // The conversion is pinned: Math.round(0.5 × (6 − 1)) = Math.round(2.5) = 3.
    expect(onStep).toHaveBeenLastCalledWith(3);
  });

  it("labels the ink canvas as a slider carrying the plate's name", async () => {
    await render((host) => { host.pull.onChange(() => {}); host.ready(); }, "The cube turns inside-out");
    const ink = document.querySelector<HTMLElement>('[data-layer="ink"]');
    expect(ink?.getAttribute("role")).toBe("slider");
    expect(ink?.getAttribute("aria-label")).toBe("The cube turns inside-out");
  });

  it("operates the pull from the keyboard, with full parity (arrows step 0.04)", async () => {
    let host: PlateHost | undefined;
    const onStep = vi.fn();
    await render((h) => { host = h; h.onStep(onStep); h.pull.onChange(() => {}); h.ready(); }, "The cube turns inside-out");
    document.querySelector<HTMLElement>('[data-layer="ink"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    // Parity lives in the pull's own space: one arrow steps the pull 0.04.
    expect(host!.pull.target).toBeCloseTo(0.04, 10);
    // The lesson sees the converted index: Math.round(0.04 × 5) = 0.
    expect(onStep).toHaveBeenLastCalledWith(0);
  });

  it("moves the pull to the lesson's step: setStep(3) on a 6-step lesson parks the pull at 3/5", async () => {
    let host: PlateHost | undefined;
    await render((h) => { host = h; h.pull.onChange(() => {}); h.ready(); }, "The cube turns inside-out");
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

  // --- A1: the pull drives the lesson ---------------------------------------------------------
  it("A1: dragging the pull to 0.5 sets the lesson step to 3, exactly once", async () => {
    const setStep = vi.fn();
    await render((host) => { host.ready(); }, "The cube turns inside-out", { setStep });
    act(() => { (window as unknown as { sketch: Sketch }).sketch.set(0.5); });
    expect(setStep).toHaveBeenCalledTimes(1);
    expect(setStep).toHaveBeenCalledWith(3);
  });

  it("A1: a drag across stations leaves the pull where the hand put it (no snap to a station)", async () => {
    let host: PlateHost | undefined;
    function Harness() {
      const [step, setStep] = useState(0);
      return (
        <LessonContext.Provider value={lessonValue({ step, setStep })}>
          <PlateStage mount={(h) => { host = h; h.ready(); }} label="The cube turns inside-out" />
        </LessonContext.Provider>
      );
    }
    await act(async () => { root.render(<Harness />); });
    for (const v of [0.1, 0.3, 0.5]) act(() => { host!.pull.set(v, false); }); // 0→1→2→3, mid-drag
    expect(host!.pull.target).toBeCloseTo(0.5, 10);
  });

  it("A1: Back/Next (a provider step change 0→2) springs the pull to 0.4 and tells each scene listener once", async () => {
    let host: PlateHost | undefined;
    const onStep = vi.fn();
    const mount: PlateMount = (h) => { host = h; h.onStep(onStep); h.pull.onChange(() => {}); h.ready(); };
    await render(mount, "The cube turns inside-out");
    onStep.mockClear();
    await render(mount, "The cube turns inside-out", { step: 2 });
    expect(host!.pull.target).toBeCloseTo(0.4, 10);
    expect(host!.pull.value as number).toBeLessThan(0.4); // sprung, not snapped
    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onStep).toHaveBeenCalledWith(2);
  });

  // --- E1/E2 -----------------------------------------------------------------------------------
  it("E1: exactly one aria-live region inside the figure", async () => {
    await render((host) => { host.ready(); }, "The cube turns inside-out");
    expect(document.querySelector("figure")!.querySelectorAll("[aria-live]").length).toBe(1);
  });

  it("E2: the slider carries aria-valuetext naming the observation", async () => {
    await render((host) => { host.pull.onChange(() => {}); host.ready(); }, "The cube turns inside-out", { step: 2 }, { steps: ["A", "B", "Volume is the determinant", "D", "E", "F"].map((title) => ({ title, prompt: "p " + title, observe: "o", claim: "c " + title })) });
    expect(document.querySelector<HTMLElement>('[data-layer="ink"]')!.getAttribute("aria-valuetext")).toBe("Step 3 of 6: Volume is the determinant");
  });

  // --- C: caption = the step's prompt, description = its claim, one source --------------------------
  it("C: the caption is the step's prompt and the description is its claim", async () => {
    const steps = [0, 1, 2, 3, 4, 5].map((i) => ({ title: "T" + i, prompt: "Prompt " + i, observe: "o", claim: "Claim " + i }));
    await render((host) => { host.ready(); }, "x", { step: 1 }, { steps });
    expect(document.querySelector('[data-layer="cap"]')!.textContent).toBe("Prompt 1");
    expect(document.querySelector("figcaption")!.textContent).toBe("Claim 1");
    await render((host) => { host.ready(); }, "x", { step: 4 }, { steps });
    expect(document.querySelector('[data-layer="cap"]')!.textContent).toBe("Prompt 4");
    expect(document.querySelector("figcaption")!.textContent).toBe("Claim 4");
  });

  it("C: the stage renders no codex of its own", async () => {
    await render((host) => { host.ready(); }, "x");
    expect(document.querySelector('[data-layer="codex"]')).toBeNull();
    expect("codex" in (await new Promise<PlateHost>((res) => { render((h) => { res(h); h.ready(); }, "x"); }))).toBe(false);
  });

  // --- F1/F2 -----------------------------------------------------------------------------------
  it("F1: a sheet that fails to create degrades to the fallback and still marks ready", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => { throw new Error("no 2d"); });
    await render((host) => { host.ready(); }, "The cube turns inside-out");
    expect(document.querySelector(".plate-fallback")).not.toBeNull();
    expect(markReady).toHaveBeenCalled();
  });

  it("F2: unmounting before createSheet resolves leaves no running frame loop", async () => {
    let pending: FrameRequestCallback | null = null;
    let handle = 0;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => { pending = cb; return ++handle; });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => { pending = null; });
    act(() => { root.render(<LessonContext.Provider value={lessonValue()}><PlateStage mount={(h) => { h.ready(); }} label="x" /></LessonContext.Provider>); });
    act(() => { root.unmount(); }); // before the sheet's fonts promise settles
    root = createRoot(container); // keep afterEach's unmount valid
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(pending).toBeNull();
  });

  it("F5: the debug hook window.sketch is only installed outside production", async () => {
    await render((host) => { host.ready(); }, "x");
    expect((window as unknown as { sketch?: Sketch }).sketch).toBeDefined(); // vitest is not production
  });

  // --- K5: steps without the ruler -------------------------------------------------------------
  const handle = (h: PlateHost) => createPathHandle(h.sheet, { path: (p: number) => [100 + 800 * p, 500], label: "Prevalence" });

  it("K5: a scene that never reads host.pull gets no ruler", async () => {
    await render((h) => { h.ready(); }, "Town");
    expect(document.querySelector('[data-layer="ink"]')!.getAttribute("role")).toBeNull();
    expect(document.querySelector('[role="slider"]')).toBeNull();
  });

  it("K5: host.controls exists at mount, and a control's proxy goes in the overlay", async () => {
    await render((h) => { h.controls.add(handle(h)); h.ready(); }, "Town");
    expect(document.querySelector('[data-layer="overlay"] [role="slider"]')?.getAttribute("aria-label")).toBe("Prevalence");
  });

  it("K5: arrow keys on a control do not change the lesson step", async () => {
    const setStep = vi.fn();
    await render((h) => { h.controls.add(handle(h)); h.ready(); }, "Town", { setStep });
    const proxy = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="slider"]')!;
    act(() => { proxy.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })); });
    expect(setStep).not.toHaveBeenCalled();
  });

  it("K5: without a ruler, window.sketch drives the steps", async () => {
    const setStep = vi.fn();
    await render((h) => { h.ready(); }, "Town", { stepCount: 4, setStep });
    act(() => { (window as unknown as { sketch: Sketch }).sketch.set(1); });
    expect(setStep).toHaveBeenCalledWith(3);
  });

  it("K5: without a ruler, host.setStep asks the lesson", async () => {
    const setStep = vi.fn();
    let host: PlateHost | undefined;
    await render((h) => { host = h; h.ready(); }, "Town", { stepCount: 4, setStep });
    act(() => { host!.setStep(2); });
    expect(setStep).toHaveBeenCalledWith(2);
  });

  it("K5: a deep link to step 3 of 4 tells the scene 2 first", async () => {
    const onStep = vi.fn();
    await render((h) => { h.onStep(onStep); h.ready(); }, "Town", { step: 2, stepCount: 4 });
    expect(onStep.mock.calls[0][0]).toBe(2);
  });

  it("K5: without a ruler, a lesson step change tells each scene listener once", async () => {
    const onStep = vi.fn();
    const mount: PlateMount = (h) => { h.onStep(onStep); h.ready(); };
    await render(mount, "Town", { stepCount: 4 });
    onStep.mockClear();
    await render(mount, "Town", { step: 2, stepCount: 4 });
    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onStep).toHaveBeenCalledWith(2);
  });

  it("K5: unmounting removes the controls' proxies", async () => {
    await render((h) => { h.controls.add(handle(h)); h.ready(); }, "Town");
    act(() => { root.unmount(); });
    expect(document.querySelector('[role="slider"]')).toBeNull();
    root = createRoot(container);
  });

  // --- K6: the caption's place -----------------------------------------------------------------
  it("K6: captionBox moves the caption to the scene's place", async () => {
    let host: PlateHost | undefined;
    await render((h) => { host = h; h.captionBox([100, 200, 600, 60], "left"); h.ready(); }, "Town");
    const L = host!.sheet.layout as unknown as { ox: number; oy: number; scale: number };
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    expect(parseFloat(cap.style.left)).toBeCloseTo(L.ox + 100 * L.scale, 3);
    expect(parseFloat(cap.style.top)).toBeCloseTo(L.oy + 200 * L.scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(600 * L.scale, 3);
    expect(cap.style.textAlign).toBe("left");
  });

  it("K6: without captionBox the caption keeps its band", async () => {
    await render((h) => { h.ready(); }, "Town");
    expect(document.querySelector<HTMLElement>('[data-layer="cap"]')!.style.left).toBe("");
  });
});