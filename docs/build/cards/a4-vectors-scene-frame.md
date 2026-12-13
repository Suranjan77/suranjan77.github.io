# Card A4: the vectors-and-dot-product scene frame — sundial, word-rose and toggle controls

Owner: qwen. Depends on: A1, A2.

## Goal

Replace A1's `Scene.tsx` stub with the full copperplate frame for `vectors-and-dot-product`: frozen `LAYOUT` constants matching the design's 1920 × 1080 world, the three controls from `host.controls` (rod `a` via `createPoint` with `draw: false`, query rod via `createDial` with `draw: false`, reach/direction toggle via `createChoice` with `draw: false`), custom keyboard shortcuts (5° swings and Shift half-unit length notches on `a`; `[` and `]` turning the query rod; Space flipping the toggle), `host.onStep` writing `START[step]` and resetting `seen` before writing, settled polling, `host.captionBox`, border and running head *Vectors*. Never reads `host.pull`. Figures are drawn by A5–A9.

## Read

- `docs/lessons/linear-algebra.md` lines 35–96 — Composition, Control, Steps.
- `docs/build/cards/a1-vectors-model.md` and `docs/build/cards/a2-vectors-checks.md` — model and checks contracts.
- `docs/build/cards/p83-mle-scene-frame.md` lines 125–320 — house pattern for `PlateStage`, `useMemo` mount, `auto` guard, settled poll, and jsdom test harness.
- `src/viz/plate/controls/point.js`, `dial.js`, `choice.js` — exact control options and proxy roles.

## Files

- Modify: `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx` (replace stub)
- Create: `src/viz/linear-algebra/vectors-and-dot-product/Scene.test.tsx`

## Interface

Frozen `LAYOUT` exported (or module-level const) for A5–A9:
- `border: [70, 44, 1850, 1036]`
- `head: [960, 100]` (running head `"Vectors"`)
- `dial: { cx: 620, cy: 560, r: 330, scale: 142.5 }` (`b` tip at `(620 + 2 * 142.5, 560) = (905, 560)`)
- `strip: [300, 950, 940, 990]`, `valueAt: [620, 1010]`
- `rose: { cx: 1450, cy: 330, r: 210, scale: 110 }`
- `ledger: [1240, 620, 1840, 950]` (right edge trimmed 20 px from 1860 so it stays inside the 1850 border)
- `toggle: { reach: [1370, 982], direction: [1550, 982] }` (sits cleanly above captionBox)
- `captionBox: [1180, 1002, 660, 34]` with align `"left"` (right edge 1840 inside border)

Coordinate helpers:
- `ptForRod(angleDeg, len): [number, number]` → `[cx + len * scale * Math.cos(angleDeg * DEG), cy - len * scale * Math.sin(angleDeg * DEG)]` (y-up math to canvas y-down).
- `rodForPt([x, y]): { angleDeg: number; len: number }` → `dx = (x - cx) / scale`, `dy = (cy - y) / scale`, `len = Math.min(LEN_MAX, Math.hypot(dx, dy))`, `angleDeg = ((Math.atan2(dy, dx) / DEG) + 360) % 360`.

Controls (Tab order: rod `a`, query rod, toggle):
1. `rodA = createPoint(host.sheet, { bounds: [cx - r, cy - r, cx + r, cy + r], label: "rod a on the sundial", valueText: ..., init: ptForRod(START[0].angleDeg, START[0].len), draw: false })`.
   - `valueText`: `"the rod: ${Math.round(angleDeg)} degrees, ${(len / 2).toFixed(2)} times b"`.
   - Custom capture-phase `keydown` on `rodA.proxy`: ArrowLeft/ArrowRight swing `angleDeg` by `±5°` (preventing default); Shift+ArrowUp/ArrowRight/ArrowDown/ArrowLeft change `len` in `0.5`-unit notches clamped to `[0.5, LEN_MAX]` (reaching `2.0` from `1.0` in 2 presses at step 4).
2. `queryDial = createDial(host.sheet, { centre: [rose.cx, rose.cy], radius: rose.r, min: 0, max: 360, from: 0, to: Math.PI * 2, step: 5, label: "query rod on the word-rose", valueText: (v) => \`query at ${Math.round(v)} degrees\`, init: START[0].queryDeg, draw: false })`.
   - `host.onKey` also handles `[` (query − 5°) and `]` (query + 5°), wrapped into `[0, 360]`, without swallowing ← / →.
3. `modeToggle = createChoice(host.sheet, { options: [{ id: "reach", label: "by reach", at: LAYOUT.toggle.reach }, { id: "direction", label: "by direction", at: LAYOUT.toggle.direction }], label: "ranking mode", init: "reach", grab: 70, draw: false })`.
   - Custom `keydown` on `modeToggle.proxy`: Space flips between `"reach"` and `"direction"`.

State, `onStep`, and `settled`:
- `ctrl = { angleDeg, len, queryDeg, mode }` and `seen = { rodMoved: false, leaders: [leaderByDot(queryAtAngle(s.queryDeg))], toggledDirection: false }`.
- `host.onStep((step) => { ... })` resets `seen` **before** writing `START[step]` under `auto = true`, updates `rodA.set(..., true)`, `queryDial.set(..., true)`, `modeToggle.set(...)`, then sets `auto = false` and calls `feed()`.
- `host.sheet.onFrame` polls `rodA` and `queryDial` rest (`|value - target| < 1e-9`) and calls `feed()` only when `settled` flips.
- `cut()` builds `borderInk(ink, LAYOUT.border)` inside `mount` and in `build()`. `draw` draws `ink` and `engraveText(ctx, "Vectors", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 })`.

## Behaviour checklist

- **Refit on resize**: `PlateStage` and `sheet` recompute `ox/oy/scale`; every control's `place()` repositions its proxy, `host.captionBox` follows the fit automatically, and `build()` recuts the border on orientation flip.
- **Focus-leave stops gestures**: no `setInterval` or latched key state; pointer release and blur leave `rodA.dragging` and `queryDial.dragging` false.
- **`sheet.invalidate()` triggers**: rod `a` drag/key (`rodA.set`), query dial turn or `[`/`]` (`queryDial.set`), toggle pick or Space (`modeToggle.set`), step change (`host.onStep`), and `host.captionBox`.

## Tests (copy exactly)

Create `src/viz/linear-algebra/vectors-and-dot-product/Scene.test.tsx`:

```tsx
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { LessonContext, type LessonContextValue } from "@/features/lesson/context";
import VectorsScene from "./Scene";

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

describe("VectorsScene frame", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let report: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.matchMedia = vi.fn((q: string) => ({ matches: q === "(prefers-reduced-motion: reduce)", media: q, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts = { load: () => Promise.resolve([]) };
    (globalThis as { Path2D?: unknown }).Path2D = class { moveTo() {} lineTo() {} closePath() {} };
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

  const renderAt = async (step = 0) => {
    const value: LessonContextValue = { slug: "vectors-and-dot-product", step, stepCount: 6, setStep: () => {}, markReady: () => {}, report };
    await act(async () => { root.render(<LessonContext.Provider value={value}><VectorsScene /></LessonContext.Provider>); });
  };

  const sliders = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="slider"]')];
  const radios = () => [...document.querySelectorAll<HTMLElement>('[data-layer="overlay"] [role="radio"]')];
  const press = (el: HTMLElement, key: string, shiftKey = false) => {
    act(() => { el.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true })); });
  };

  it("mounts three controls in tab order (rod a, query dial, mode toggle) without host.pull", async () => {
    await renderAt(0);
    const s = sliders();
    expect(s).toHaveLength(2);
    expect(s[0].getAttribute("aria-label")).toBe("rod a on the sundial");
    expect(s[1].getAttribute("aria-label")).toBe("query rod on the word-rose");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["by reach", "by direction"]);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("step 4: two Shift+ArrowUp presses double rod a from 1.0 to 2.0", async () => {
    await renderAt(3);
    const rodA = sliders()[0];
    press(rodA, "ArrowUp", true);
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    press(rodA, "ArrowUp", true);
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });

  it("step 5 and step 6: turning query with ArrowLeft changes leader and finds a direction disagreement", async () => {
    await renderAt(4);
    const query = sliders()[1];
    press(query, "ArrowLeft");
    press(query, "ArrowLeft"); // 120 -> 110: chord -> arch
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });

    await renderAt(5);
    const query6 = sliders()[1];
    for (let k = 0; k < 4; k++) press(query6, "ArrowLeft"); // 120 -> 100
    const group = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="radiogroup"]')!;
    press(group, " ");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
});
```

## Steps

1. Create `Scene.test.tsx` and run `npx vitest run src/viz/linear-algebra/vectors-and-dot-product/Scene.test.tsx` (red).
2. Replace `Scene.tsx` with the frame implementation matching Interface and Behaviour checklist.
3. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): build vectors-and-dot-product scene frame with sundial and rose controls
