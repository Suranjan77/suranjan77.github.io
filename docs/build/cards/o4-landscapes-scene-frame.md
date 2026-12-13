# Card O4: the local-search scene frame — layout, three controls and step wiring

Owner: qwen. Depends on: O1, O2.

## Goal

Replace O1's Scene stub with the full `LocalSearchScene` frame: the frozen 1920 × 1080
`LAYOUT` and domain-to-world coordinate maps shared by O5–O10, the three kit controls
(expeditions lever 1–8, march/send lever 0–1, mode lever `"hill"` / `"random"` — all
`draw: false`, never touching `host.pull`), `onStep` resetting seen flags before writing
`START[step]`, the settled frame poll calling `host.report`, `captionBox`, `legend`, the
outer border and running head *Local Search*. No figures yet — O5–O10 draw them.

## Read

- `docs/lessons/optimisation.md` lines 43–95 — Composition, Control, Steps.
- `docs/build/cards/o1-landscapes-model.md` — `BUDGET`, `SCENE_SEED`, `GLOBAL_MIN`, `firstRingHit`.
- `docs/build/cards/o2-landscapes-checks.md` — `START`, `SPENT_TOL`, `checkMet`, `Seen`.
- `src/viz/plate/PlateStage.tsx` lines 1–100 — `PlateHost`, `captionBox`, `legend`, `onStep`,
  `report`.
- `src/viz/plate/controls/path.js` lines 1–80 and `choice.js` lines 1–80 — control options
  and keyboard behaviour (`snaps: 8`, `Home`/`End`, `ArrowRight`/`ArrowLeft`).

## Files

- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx` (replace stub)
- Create: `src/viz/optimisation/landscapes-and-local-search/Scene.test.tsx`

## Interface

Exported layout and domain maps in `Scene.tsx` (also used by O5–O10):

- `LAYOUT`:
  - `border: [70, 44, 1850, 1036]`
  - `head: [960, 88]`
  - `survey: [140, 120, 1360, 900]` (domain `x ∈ [-2.5, 2.5]`, `y ∈ [-2.1, 2.1]`, y-up)
  - `ledger: [1420, 200, 1800, 560]`
  - `expeditionsRail: [1450, 690, 1770, 690]` (path handle, `snaps: 8` → restarts 1..8)
  - `marchRail: [1450, 810, 1770, 810]` (path handle, `snaps: 2` → 0 oil full, 1 oil spent;
    `play: true`)
  - `modeLever: [180, 935, 600, 1005]` (choice `"hill"` at `[270, 970]`, `"random"` at `[490, 970]`)
  - `captionBox: [640, 948, 720, 52]` (left-aligned)
  - `legend: [1420, 870, 380, 110]`
- Domain-to-world helpers:
  - `toSurveyX(x) = 140 + ((x + 2.5) / 5.0) * 1220`
  - `toSurveyY(y) = 900 - ((y + 2.1) / 4.2) * 780`
  - `GLOBAL_MIN = [1.35, -1.05]` maps to `(1079.4, 705.0)`.
- Three controls in tab order, all `draw: false`:
  1. `expeditions`: `createPathHandle(host.sheet, { path: (p) => [1450 + p * 320, 690], label: "number of expeditions", snaps: 8, play: false, init: 0, draw: false, valueText: (p) => ... })`
     where `restarts = 1 + Math.round(p * 7)` (`"1 expedition"` / `"8 expeditions"`).
  2. `march`: `createPathHandle(host.sheet, { path: (p) => [1450 + p * 320, 810], label: "send expeditions", snaps: 2, play: true, init: 0, draw: false, valueText: (p) => ... })`
     reporting `"oil full"` at `p < 0.05`, `"180 of 180 measures spent"` at `p >= 0.95`.
  3. `mode`: `createChoice(host.sheet, { options: [{ id: "hill", label: "feeling walk", at: [270, 970] }, { id: "random", label: "blind walk", at: [490, 970] }], label: "search mode", init: "hill", draw: false })`.
- `onStep(stepIdx)`:
  - Resets `seen = { sent: false, eightSelected: false }` BEFORE programmatic writes.
  - Sets `auto = true`, looks up `s = START[stepIdx] ?? START[0]`, sets `ctrl = { ...s }`,
    calls `expeditions.set((s.restarts - 1) / 7, true)`, `march.set(s.progress, true)`,
    `mode.set(s.mode)`, sets `auto = false`, calls `feed()` and `host.sheet.invalidate()`.
- `feed()` calls `host.report({ met: checkMet({ step: host.step, controls: ctrl, settled, seen }), notes: [] })`.
- `mount` wrapped in `useMemo(..., [])` so React re-renders never remount `PlateStage`.
- Never reads `host.pull`.

### Behaviour checklist

- **Refit on resize:** `PlateStage` and `host.sheet` refit the 1920 × 1080 world via
  `ResizeObserver` and call each control's `place()` to reposition hidden keyboard proxies in
  screen pixels; `build()` re-cuts the border `B.Ink`.
- **Focus-leave stops gestures:** `createPathHandle` and `createChoice` clear active drag/play
  state on pointerup/pointercancel/blur; no interval or dangling pointer capture remains.
- **`sheet.invalidate()` triggers:**
  1. `expeditions.onChange` (any restart count change),
  2. `march.onChange` (any oil-spend progress change),
  3. `mode.onChange` (toggling feeling walk vs blind walk),
  4. `host.onStep` (applying `START[step]`),
  5. `build()` (initial mount and orientation refit).

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/Scene.test.tsx`:

```tsx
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
```

## Steps

1. Create `Scene.test.tsx` verbatim. Run vitest — red against O1's stub.
2. Replace `Scene.tsx` with the frame implementing `LAYOUT`, `toSurveyX`, `toSurveyY`, the
   three controls, `onStep`, settled poll, `captionBox`, `legend`, border and running head.
3. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): build local-search scene frame with three controls and step wiring
