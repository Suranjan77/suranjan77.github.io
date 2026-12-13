# Card O7: the expeditions — bivouac crosses, margin numbers and control rails

Owner: qwen. Depends on: O6.

## Goal

Draw each expedition's bivouac cross scratched at its starting coordinates on the survey
sheet, number each track cleanly in the survey margin, and draw the picture-native
expeditions lever (1–8 detents along `[1450..1770, 690]`) and send-expedition rail
(`[1450..1770, 810]`) that back O4's `draw: false` path handles. Creates
`draw-expeditions.ts` and `draw-expeditions.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 53–55, 71–78 — 1 to 8 climbers, bivouac crosses,
  margin numbers, expeditions lever.
- `docs/build/cards/o4-landscapes-scene-frame.md` — `LAYOUT.expeditionsRail`,
  `LAYOUT.marchRail`, `toSurveyX`, `toSurveyY`.

## Files

- Create: `src/viz/optimisation/landscapes-and-local-search/draw-expeditions.ts`
- Create: `src/viz/optimisation/landscapes-and-local-search/draw-expeditions.test.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx`

## Interface

`draw-expeditions.ts` — pure geometry + `B.Ink` cuts + canvas lettering helper:

- `EXPEDITIONS_RAIL = { x0: 1450, x1: 1770, y: 690 } as const`
- `MARCH_RAIL = { x0: 1450, x1: 1770, y: 810 } as const`
- `detentX(restarts: number): number` — `1450 + ((restarts - 1) / 7) * 320` for `restarts ∈ 1..8`.
- `marchHandleX(progress: number): number` — `1450 + Math.max(0, Math.min(1, progress)) * 320`.
- `drawExpeditions(ink: B.Ink, run: SearchRun, restarts: number, progress: number): void`:
  - Cuts a small bivouac cross (`±7 px` diagonal X) at the starting point `path[0]` of every
    expedition in `run.paths`.
  - Cuts the expeditions lever rail from `(1450, 690)` to `(1770, 690)` with 8 vertical
    detent ticks (`1..8`) and a brass-styled knob outline centred at `(detentX(restarts), 690)`.
  - Cuts the send-expedition rail from `(1450, 810)` to `(1770, 810)` with start/end stops
    and a handle knob centred at `(marchHandleX(progress), 810)`.
- `drawExpeditionLabels(ctx: CanvasRenderingContext2D, run: SearchRun, restarts: number, progress: number): void`:
  - Uses `engraveText` (never `ctx.fillText` directly) to write plain Arabic expedition
    numbers `"1"`..`"8"` beside each bivouac start (clamped inside the survey margin),
    `"Expeditions: N"` above the expeditions rail, `"1"` and `"8"` at its ends, and
    `"Oil full"` / `"Send climbers"` / `"Spent"` along the send rail. No forbidden words.

Scene wiring (`Scene.tsx`):
- Import `drawExpeditions`, `drawExpeditionLabels` from `./draw-expeditions`.
- Cut `expInk` on state change and draw `expInk.draw(ctx, Infinity)` +
  `drawExpeditionLabels(ctx, run, ctrl.restarts, ctrl.progress)` inside `draw()`.

### Behaviour checklist

- **Refit on resize:** all coordinates are world-space; `build()` re-cuts `expInk`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `expeditions.onChange`, `march.onChange`,
  `mode.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/draw-expeditions.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, runSearch } from "./model";
import {
  EXPEDITIONS_RAIL,
  MARCH_RAIL,
  detentX,
  drawExpeditions,
  marchHandleX,
} from "./draw-expeditions";

describe("draw-expeditions", () => {
  it("maps restarts 1..8 evenly along EXPEDITIONS_RAIL", () => {
    expect(detentX(1)).toBeCloseTo(EXPEDITIONS_RAIL.x0, 6);
    expect(detentX(8)).toBeCloseTo(EXPEDITIONS_RAIL.x1, 6);
    expect(detentX(4) - detentX(3)).toBeCloseTo(320 / 7, 4);
  });

  it("maps march progress 0..1 along MARCH_RAIL with clamping", () => {
    expect(marchHandleX(0)).toBe(MARCH_RAIL.x0);
    expect(marchHandleX(1)).toBe(MARCH_RAIL.x1);
    expect(marchHandleX(-0.5)).toBe(MARCH_RAIL.x0);
    expect(marchHandleX(1.5)).toBe(MARCH_RAIL.x1);
  });

  it("cuts two cross strokes per bivouac plus both control rails", () => {
    const run1 = runSearch("hill", 1, BUDGET, SCENE_SEED);
    const run8 = runSearch("hill", 8, BUDGET, SCENE_SEED);
    const ink1 = new B.Ink();
    const ink8 = new B.Ink();
    drawExpeditions(ink1, run1, 1, 0);
    drawExpeditions(ink8, run8, 8, 1);
    expect(ink1.count()).toBeGreaterThan(10);
    // 7 additional bivouac crosses = 14 additional strokes
    expect(ink8.count() - ink1.count()).toBe(14);
  });
});
```

## Steps

1. Create `draw-expeditions.test.ts` verbatim. Run vitest — red.
2. Create `draw-expeditions.ts` implementing the interface above. Run vitest — green.
3. Wire `drawExpeditions` and `drawExpeditionLabels` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): draw expedition bivouac crosses, numbers and lever rails
