# Card O19: the night chart — hollows in hachure, 32 birds and the ringed four

Owner: qwen. Depends on: O18.

## Goal

Draw the breeding chart filling `[140, 120, 1380, 960]`: the range's hollows cut beneath as
faint contour hachure sampled from `ruggedLoss`, thirty-two star positions hung over them
from `evolveGa(POP_SIZE, season, sigma, SCENE_SEED)`, each bird's wing-span and stroke
weight reflecting its fitness (lower loss = larger, bolder bird), and the four best lines
(`pop.slice(0, RINGED_COUNT)`) ringed in `PIGMENT.optimisation` (`#a35a2e`) via `Wash` and a
crisp ring outline. Creates `draw-chart.ts` and `draw-chart.test.ts` and wires them into
`Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 130–135, 182–188 — night chart `[140, 120]` to
  `[1380, 960]`, 32 birds sized by fitness, top 4 ringed in accent.
- `docs/build/cards/o18-genetic-scene-frame.md` — `LAYOUT.chart`, `toChartX`, `toChartY`.
- `src/viz/optimisation/genetic-algorithm/model.ts` — `POP_SIZE`, `RINGED_COUNT`,
  `GaGeneration`, `Individual`.

## Files

- Create: `src/viz/optimisation/genetic-algorithm/draw-chart.ts`
- Create: `src/viz/optimisation/genetic-algorithm/draw-chart.test.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx`

## Interface

`draw-chart.ts` — pure geometry, `B.Ink` cuts, and `Wash` highlights:

- `CHART_BOX = [140, 120, 1380, 960] as const`
- `toChartX(x: number): number` — `140 + ((x + 2.5) / 5.0) * 1240`.
- `toChartY(y: number): number` — `960 - ((y + 2.1) / 4.2) * 840`.
- `birdSpan(loss: number): number` — maps `loss` in `[0.4, 2.6]` monotonically to wingspan
  radius `[13, 5]` world units (clamped: fitter birds with lower loss are strictly larger).
- `drawNightChart(ink: B.Ink, wash: Wash, gen: GaGeneration): void`:
  - Cuts the chart frame `CHART_BOX` and faint hollow hachures across a 28 × 18 grid
    where `ruggedLoss(x, y) < 1.65`.
  - For each of the 32 individuals in `gen.pop`: computes `(wx, wy)` via `toChartX`/`toChartY`
    and `span = birdSpan(ind.loss)`, cuts a two-wing V-bird glyph + body dot into `ink`.
  - For the first `RINGED_COUNT` (4) individuals: cuts a surrounding ring of radius
    `span + 7` and adds a burnt-sienna `Wash` disc (`color: PIGMENT.optimisation`,
    `alpha: 0.22`).

Scene wiring (`Scene.tsx`):
- Import `drawNightChart` from `./draw-chart` and `Wash` from `@/viz/plate/engine/index.js`.
- On `wheel` or `crank` change (or `onStep`), compute `gen = evolveGa(POP_SIZE, ctrl.season, ctrl.sigma, SCENE_SEED)`,
  rebuild `chartInk` and `chartWash`, and draw `chartWash.draw(ctx, Infinity)` then
  `chartInk.draw(ctx, Infinity)` inside `draw()`.

### Behaviour checklist

- **Refit on resize:** all coordinates live inside `CHART_BOX`; `build()` re-cuts `chartInk`
  and `chartWash`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `wheel.onChange`, `crank.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/draw-chart.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { GLOBAL_MIN } from "../landscapes-and-local-search/model";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";
import { CHART_BOX, birdSpan, drawNightChart, toChartX, toChartY } from "./draw-chart";

describe("draw-chart", () => {
  it("maps domain coordinates into CHART_BOX with GLOBAL_MIN at (1094.8, 750)", () => {
    expect(CHART_BOX).toEqual([140, 120, 1380, 960]);
    expect(toChartX(-2.5)).toBeCloseTo(140, 6);
    expect(toChartX(2.5)).toBeCloseTo(1380, 6);
    expect(toChartY(-2.1)).toBeCloseTo(960, 6);
    expect(toChartY(2.1)).toBeCloseTo(120, 6);
    expect(toChartX(GLOBAL_MIN[0])).toBeCloseTo(1094.8, 2);
    expect(toChartY(GLOBAL_MIN[1])).toBeCloseTo(750, 2);
  });

  it("gives fitter birds strictly wider wingspans than poor birds", () => {
    expect(birdSpan(0.43)).toBeGreaterThan(birdSpan(1.5));
    expect(birdSpan(1.5)).toBeGreaterThan(birdSpan(2.4));
    expect(birdSpan(0.1)).toBeLessThanOrEqual(13);
    expect(birdSpan(5.0)).toBeGreaterThanOrEqual(5);
  });

  it("cuts deterministic hollows, 32 birds and 4 ringed elites", () => {
    const gen = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const a = new B.Ink();
    const b = new B.Ink();
    const wa = new Wash();
    const wb = new Wash();
    drawNightChart(a, wa, gen);
    drawNightChart(b, wb, gen);
    expect(a.count()).toBeGreaterThan(80);
    expect(b.count()).toBe(a.count());
  });
});
```

## Steps

1. Create `draw-chart.test.ts` verbatim. Run vitest — red.
2. Create `draw-chart.ts` implementing the interface above. Run vitest — green.
3. Wire `drawNightChart` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): draw night chart with hollow hachures, 32 birds and ringed elites
