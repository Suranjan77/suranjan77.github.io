# Card O18: the genetic-algorithm scene frame — layout, wheel, crank and step wiring

Owner: qwen. Depends on: O15, O16.

## Goal

Replace O15's Scene stub with the full `GeneticAlgorithmScene` frame: the frozen 1920 × 1080
`LAYOUT` and chart coordinate maps shared by O19–O24, the two kit controls (the brass
scatter wheel `createDial` for σ ∈ [0.02, 0.85] and the season crank `createPathHandle` for
seasons 0..20 — both `draw: false`, never touching `host.pull`), `onStep` resetting
`lowSeen`/`highSeen` before writing `START[step]`, the settled frame poll calling
`host.report`, `captionBox`, `legend`, outer border and running head *Pedigree Chart*. No
figures yet — O19–O24 draw them.

## Read

- `docs/lessons/optimisation.md` lines 128–181 — Composition, Control, Steps.
- `docs/build/cards/o15-genetic-model.md` — `POP_SIZE`, `SCENE_SEED`, `evolveGa`.
- `docs/build/cards/o16-genetic-checks.md` — `START`, `SIGMA_MIN`, `SIGMA_MAX`,
  `LOW_SIGMA_THR`, `HIGH_SIGMA_THR`, `checkMet`, `Seen`.
- `src/viz/plate/controls/dial.js` lines 1–80 and `path.js` lines 1–80 — `Home`/`End` and
  `snaps` keyboard behaviour.

## Files

- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx` (replace stub)
- Create: `src/viz/optimisation/genetic-algorithm/Scene.test.tsx`

## Interface

Exported layout and domain maps in `Scene.tsx` (also used by O19–O24):

- `LAYOUT`:
  - `border: [70, 44, 1850, 1036]`
  - `head: [960, 88]`
  - `chart: [140, 120, 1380, 960]` (domain `x ∈ [-2.5, 2.5]`, `y ∈ [-2.1, 2.1]`, y-up)
  - `loom: [170, 700, 760, 940]` (pedigree breeding bench)
  - `wheel: [845, 780, 58]` (scatter wheel centre and radius)
  - `crankRail: [790, 900, 960, 900]` (season crank path, `snaps: 21` → seasons `0..20`)
  - `struck: [1460, 160, 1820, 520]` (struck ledger in chart margin)
  - `glass: [1620, 620, 90, 60]` (diversity glass centre `[1620, 620]`, half-width 90, half-height 60)
  - `captionBox: [800, 978, 1000, 44]` (left-aligned)
  - `legend: [1460, 730, 360, 130]`
- Domain-to-world helpers:
  - `toChartX(x) = 140 + ((x + 2.5) / 5.0) * 1240`
  - `toChartY(y) = 960 - ((y + 2.1) / 4.2) * 840`
- Two controls in tab order, both `draw: false`:
  1. `wheel`: `createDial(host.sheet, { centre: [845, 780], radius: 58, min: SIGMA_MIN, max: SIGMA_MAX, from: (-3 * Math.PI) / 4, to: (3 * Math.PI) / 4, init: 0.25, label: "scatter wheel", draw: false, valueText: (v) => \`scatter ${v.toFixed(2)}\` })`.
  2. `crank`: `createPathHandle(host.sheet, { path: (p) => [790 + p * 170, 900], snaps: 21, play: true, init: 0, label: "season crank", draw: false, valueText: (p) => \`season ${Math.round(p * 20)}\` })`.
- Seen-flag rules (raised by hand only, guarded by `auto`):
  - Whenever `!auto && ctrl.season >= 8`: if `ctrl.sigma <= LOW_SIGMA_THR` set `seen.lowSeen = true`;
    if `ctrl.sigma >= HIGH_SIGMA_THR` set `seen.highSeen = true`.
- `onStep(stepIdx)`:
  - Resets `seen = { lowSeen: false, highSeen: false }` BEFORE programmatic writes.
  - Sets `auto = true`, looks up `s = START[stepIdx] ?? START[0]`, sets `ctrl = { ...s }`,
    calls `wheel.set(s.sigma, true)`, `crank.set(s.season / 20, true)`, sets `auto = false`,
    calls `feed()` and `host.sheet.invalidate()`.
- `mount` wrapped in `useMemo(..., [])`. Never reads `host.pull`.

### Behaviour checklist

- **Refit on resize:** `PlateStage` and `host.sheet` refit the 1920 × 1080 world via
  `ResizeObserver` and reposition both hidden keyboard proxies via `place()`; `build()`
  re-cuts the border `B.Ink`.
- **Focus-leave stops gestures:** `createDial` and `createPathHandle` cancel active drag or
  play on pointerup/pointercancel/blur.
- **`sheet.invalidate()` triggers:**
  1. `wheel.onChange` (any σ change),
  2. `crank.onChange` (any season change),
  3. `host.onStep` (applying `START[step]`),
  4. `build()` (initial mount and orientation refit).

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/Scene.test.tsx`:

```tsx
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import GeneticAlgorithmScene from "./Scene";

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

describe("GeneticAlgorithmScene frame", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn>;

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
    slug: "genetic-algorithm",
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
          <GeneticAlgorithmScene />
        </LessonContext.Provider>,
      );
    });
  }

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const key = (el: HTMLElement, k: string) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); });
  };

  it("mounts scatter wheel and season crank in tab order at step 1 arrival", async () => {
    await render({ step: 0 });
    const s = sliders();
    expect(s).toHaveLength(2);
    expect(s[0].getAttribute("aria-label")).toBe("scatter wheel");
    expect(s[0].getAttribute("aria-valuemin")).toBe("0.02");
    expect(s[0].getAttribute("aria-valuemax")).toBe("0.85");
    expect(s[0].getAttribute("aria-valuenow")).toBe("0.25");
    expect(s[1].getAttribute("aria-label")).toBe("season crank");
    expect(s[1].getAttribute("aria-valuenow")).toBe("0");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("passes step 1 after cranking to season 12 with sigma = 0.25", async () => {
    await render({ step: 0 });
    const crank = sliders()[1];
    for (let i = 0; i < 12; i++) key(crank, "ArrowRight");
    expect(crank.getAttribute("aria-valuetext")).toBe("season 12");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("passes step 2 after witnessing both scatter extremes (Home 0.02 and End 0.85)", async () => {
    await render({ step: 1 });
    const wheel = sliders()[0];
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    key(wheel, "Home");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.02");
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    key(wheel, "End");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0.85");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
```

## Steps

1. Create `Scene.test.tsx` verbatim. Run vitest — red against O15's stub.
2. Replace `Scene.tsx` with the frame implementing `LAYOUT`, `toChartX`, `toChartY`, `wheel`,
   `crank`, `onStep`, settled poll, `captionBox`, `legend`, border and running head.
3. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): build genetic-algorithm scene frame with wheel and crank controls
