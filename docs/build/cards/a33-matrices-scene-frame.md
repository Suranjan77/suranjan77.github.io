# Card A33: the matrices-as-transformations scene frame — turn rail, order toggle and bench layout

Owner: qwen. Depends on: A30, A31.

## Goal

Replace A30's `Scene.tsx` stub with the cutter's bench scene frame: the frozen `LAYOUT`
constants, the two controls (`createPathHandle` for the turn rail arc under the bench with
`draw: false`, and `createChoice` for the `A·B ⇄ B·A` order toggle with `draw: false`), keyboard
shortcuts `[` / `]` (±5° turn) and `Space` on the order toggle, `host.onStep` writing `START[step]`
and resetting `seen` before programmatic writes, `host.report` on settle, `host.captionBox`,
`host.legend`, border, running head *Space*, and title/question lettering. The scene NEVER reads
`host.pull`. Figures are drawn by A34–A38.

## Read

- `docs/lessons/linear-algebra.md` lines 219–250 — Composition and Control blocks.
- `docs/build/cards/a30-matrices-model.md` — `MAX_TURN_DEG`, `OrderId`.
- `docs/build/cards/a31-matrices-checks.md` — `START`, `TURN_AWAY_DEG`, `checkMet`, `Seen`.
- `docs/build/cards/p83-mle-scene-frame.md` — house pattern for frozen `LAYOUT`, `useMemo` mount, `auto` guard, settled poll, and jsdom `Scene.test.tsx`.
- `src/viz/plate/controls/path.js` lines 17–120 — `createPathHandle` (`play: false`, `draw: false`, `ArrowRight`/`ArrowLeft` step `0.04`).
- `src/viz/plate/controls/choice.js` lines 12–98 — `createChoice` (`draw: false`, `role="radiogroup"`).

## Files

- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (replace stub)
- Create: `src/viz/linear-algebra/matrices-as-transformations/Scene.test.tsx`

## Interface — `Scene.tsx`

- Export `LAYOUT` (frozen world 1920 × 1080 constants):
  - `border: [70, 44, 1850, 1036]`
  - `head: [120, 88]` (running head *Space*)
  - `title: [690, 118]` (*Matrices as transformations*)
  - `question: [690, 152]` (*What does a matrix do to space?*)
  - `bench: [200, 640, 1180, 960]`
  - `swanHead: [640, 560]`
  - `turnRadius: 380`
  - `blockView: [260, 180, 760, 520]`
  - `strip: [240, 985, 1140, 1030]`
  - `detAt: [1180, 1005]`
  - `legend: [1330, 150, 480, 210]`
  - `cradles: [1330, 390, 1780, 595]`
  - `orderPlate: [1330, 620, 1620, 720]`
  - `footprint: [1330, 800, 1660, 980]`
  - `captionBox: [1300, 1000, 520, 36]`
- Export `turnArcPoint(p: number): [number, number]`: maps `p ∈ [0, 1]` to `turnDeg = (p - 0.5) * 2 * MAX_TURN_DEG` (`-50..+50`) along the arc centred at `LAYOUT.swanHead` with radius `LAYOUT.turnRadius`, angle `a = Math.PI / 2 - (turnDeg * Math.PI) / 180`. At `p = 0.5`: `[640, 940]`; at `p = 0`: `[348.90, 804.26]`; at `p = 1`: `[931.10, 804.26]`.
- Export `degFromPath(p: number): number` = `(p - 0.5) * 2 * MAX_TURN_DEG` and `pathFromDeg(deg: number): number` = `0.5 + deg / (2 * MAX_TURN_DEG)`.
- Controls registered on `host.controls` in design Tab order:
  1. `turnRail = createPathHandle(host.sheet, { path: turnArcPoint, label: "the bench turns, 50 degrees either way", init: 0.5, play: false, draw: false, valueText: (p) => \`bench turned \${Math.round(degFromPath(p))} degrees\` })`.
  2. `orderToggle = createChoice(host.sheet, { options: [{ id: "AB", label: "turn then shear", at: [1405, 670] }, { id: "BA", label: "shear then turn", at: [1545, 670] }], label: "swap the order of the two rules", init: "AB", grab: 75, draw: false })`.
- Keyboard shortcuts via `host.onKey`:
  - `[` turns left by 5° (`turnRail.set(pathFromDeg(Math.max(-MAX_TURN_DEG, ctrl.turnDeg - 5)), false)`), `]` turns right by 5°; both count as hand turns (not wrapped in `auto = true`) and call `host.sheet.invalidate()`.
  - `Space` when `orderToggle.proxy` has focus (or when `host.step === 4` and focus is on the canvas) toggles `orderToggle.set(ctrl.order === "AB" ? "BA" : "AB")` and calls `host.sheet.invalidate()`.
  - Never swallow `ArrowLeft` / `ArrowRight` on `window` so page step navigation keeps working.
- `host.onStep(idx)`: resets `seen = { turnedAway: false, turnTotalDeg: 0, abSeen: true, baSeen: false }`, sets `auto = true`, writes `START[idx]` into `ctrl`, `turnRail.set(pathFromDeg(s.turnDeg), true)`, `orderToggle.set(s.order)`, sets `auto = false`, calls `feed()` and `host.sheet.invalidate()`.
- `watchTurn(p)`: when `!auto`, computes `nextDeg = degFromPath(p)`, adds `Math.abs(nextDeg - prevDeg)` to `seen.turnTotalDeg`, sets `seen.turnedAway = true` when `Math.abs(nextDeg) >= TURN_AWAY_DEG`, updates `ctrl.turnDeg = nextDeg`, calls `feed()`.
- `watchOrder(id)`: when `!auto`, updates `ctrl.order = id as OrderId`, sets `seen.abSeen` / `seen.baSeen`, calls `feed()`.
- Settled poll via `host.sheet.onFrame`: `Math.abs(turnRail.value - turnRail.target) < 1e-9`; updates `settled` and calls `feed()` only when `settled` changes; returns `false`.
- `cut()` inside mount + `build()`: cuts `borderInk(ink, LAYOUT.border)`. `draw(ctx)` draws border, running head *Space* (left, `FONTS.roman`, 22), title *Matrices as transformations* (`FONTS.roman`, 36), question *What does a matrix do to space?* (`FONTS.italic`, 22).
- Calls `host.legend(LAYOUT.legend)` and `host.captionBox(LAYOUT.captionBox, "left")` and `host.ready()`.
- Never reads `host.pull`. Default export stays `MatricesScene`.

## Behaviour checklist

- **Refit on resize**: `PlateStage` calls `control.place()` and `placeLegend`/`placeCaption` on every layout change; `build()` recuts `borderInk` on orientation/layout rebuild. No scene element caches raw screen pixels.
- **Focus-leave stops gestures**: `turnRail` and `orderToggle` are K1 controls whose drag ends on `pointerup`/`pointercancel` and whose `play` is `false`; no custom hold or timer runs on focus loss.
- **`sheet.invalidate()` triggers**: (1) `turnRail` drag/key/set (internal to `createPathHandle`), (2) `orderToggle` click/key/set (internal to `createChoice`), (3) `[` / `]` and `Space` in `host.onKey`, (4) `host.onStep` arrival, (5) `host.legend` and `host.captionBox`.

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/Scene.test.tsx`:

```tsx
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
  let report: ReturnType<typeof vi.fn>;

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
    report = vi.fn();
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
    expect(turnArcPoint(0.5)).toEqual([640, 940]);
    const left = turnArcPoint(0);
    const right = turnArcPoint(1);
    expect(left[0]).toBeCloseTo(348.9, 1);
    expect(right[0]).toBeCloseTo(931.1, 1);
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
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("passes step 0 when turned past 15° with Shift+ArrowRight and brought back", async () => {
    await render(0);
    const rail = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="slider"]')!;
    act(() => { rail.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true, cancelable: true })); });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    act(() => { rail.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true, cancelable: true })); });
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("passes step 4 when the order toggle switches to shear then turn", async () => {
    await render(4);
    const group = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]')!;
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    act(() => { group.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })); });
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
```

## Steps

1. Create `Scene.test.tsx` verbatim; run vitest on it — red against A30's stub.
2. Replace `Scene.tsx` with the frame above; rerun — green.
3. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): frame the cutter's bench scene with turn rail and order toggle
