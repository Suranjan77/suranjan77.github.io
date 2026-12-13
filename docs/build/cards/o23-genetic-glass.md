# Card O23: the diversity glass — settling sand-line driven by exact model spread

Owner: qwen. Depends on: O22.

## Goal

Draw the diversity glass centred at `(1620, 620)`: a shallow glass dish into which each
season's chart-spread (`gen.diversity`) is poured as a settling sand-line. At `σ = 0.02`
(`diversity ≈ 0.036`) the dish reads nearly empty; at `σ = 0.25` (`diversity ≈ 0.35–0.41`)
it holds a mid-level bed; at `σ = 0.85` (`diversity ≈ 1.03–1.28`) it reads nearly full.
Creates `draw-glass.ts` and `draw-glass.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 145–148, 179–180, 188–189 — shallow glass dish at
  `(1620, 620)`, settling sand-line equals model `diversity`.
- `docs/build/cards/o15-genetic-model.md` — `diversity` pins (`0.0357`, `0.3502`, `1.0255`
  at season 8; `0.0304`, `0.4141`, `1.2846` at season 12).
- `docs/build/cards/o18-genetic-scene-frame.md` — `LAYOUT.glass` (`[1620, 620, 90, 60]`).

## Files

- Create: `src/viz/optimisation/genetic-algorithm/draw-glass.ts`
- Create: `src/viz/optimisation/genetic-algorithm/draw-glass.test.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx`

## Interface

`draw-glass.ts` — pure geometry, `B.Ink` cuts, `Wash` sand bed, and `engraveText` readout:

- `GLASS = { cx: 1620, cy: 620, halfW: 90, halfH: 60, maxDiv: 1.25 } as const`
- `sandFillFraction(diversity: number): number` — `Math.max(0, Math.min(1, diversity / GLASS.maxDiv))`.
- `sandLineY(diversity: number): number` — maps fill fraction `0..1` from dish floor
  `cy + halfH - 8` (`672`) up to dish rim `cy - halfH + 14` (`574`).
- `drawDiversityGlass(ink: B.Ink, wash: Wash, diversity: number): void`:
  - Cuts the shallow glass dish outline (curved rim, flared walls, flat base) around
    `(1620, 620)` and graduation ticks on the side.
  - Cuts the settling sand-line at `sandLineY(diversity)` and horizontal sand hachures below
    it, plus a burnt-sienna `Wash` polygon (`color: PIGMENT.optimisation`, `alpha: 0.24`)
    filling the sand bed whenever `sandFillFraction(diversity) > 0.01`.
- `drawDiversityGlassText(ctx: CanvasRenderingContext2D, diversity: number): void`:
  - Uses `engraveText` to write `"Diversity Glass"` above the rim and
    `\`spread ${diversity.toFixed(2)}\`` beneath the base. No forbidden words.

Scene wiring (`Scene.tsx`):
- Import `drawDiversityGlass`, `drawDiversityGlassText` from `./draw-glass`.
- Cut `glassInk` and `glassWash` from `gen.diversity` on state change and draw them inside
  `draw()`.

### Behaviour checklist

- **Refit on resize:** world coordinates centred at `(1620, 620)`; `build()` re-cuts
  `glassInk` and `glassWash`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `wheel.onChange`, `crank.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/draw-glass.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";
import {
  GLASS,
  drawDiversityGlass,
  sandFillFraction,
  sandLineY,
} from "./draw-glass";

describe("draw-glass", () => {
  it("centres the dish at (1620, 620) and clamps fill fraction to [0, 1]", () => {
    expect(GLASS.cx).toBe(1620);
    expect(GLASS.cy).toBe(620);
    expect(sandFillFraction(0)).toBe(0);
    expect(sandFillFraction(-0.5)).toBe(0);
    expect(sandFillFraction(GLASS.maxDiv)).toBe(1);
    expect(sandFillFraction(3)).toBe(1);
  });

  it("reads near-empty at sigma 0.02, mid at 0.25 and near-full at 0.85", () => {
    const low = evolveGa(POP_SIZE, 8, 0.02, SCENE_SEED).diversity;
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED).diversity;
    const high = evolveGa(POP_SIZE, 8, 0.85, SCENE_SEED).diversity;
    expect(sandFillFraction(low)).toBeLessThan(0.1);
    expect(sandFillFraction(mid)).toBeGreaterThan(0.2);
    expect(sandFillFraction(mid)).toBeLessThan(0.5);
    expect(sandFillFraction(high)).toBeGreaterThan(0.8);
    // Higher fill sits higher (smaller y) in world coordinates
    expect(sandLineY(high)).toBeLessThan(sandLineY(mid));
    expect(sandLineY(mid)).toBeLessThan(sandLineY(low));
  });

  it("cuts more sand hachures when the dish is fuller", () => {
    const empty = new B.Ink();
    const full = new B.Ink();
    drawDiversityGlass(empty, new Wash(), 0.03);
    drawDiversityGlass(full, new Wash(), 1.1);
    expect(full.count()).toBeGreaterThan(empty.count());
  });
});
```

## Steps

1. Create `draw-glass.test.ts` verbatim. Run vitest — red.
2. Create `draw-glass.ts` implementing the interface above. Run vitest — green.
3. Wire `drawDiversityGlass` and `drawDiversityGlassText` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): draw diversity glass with settling sand-line from model spread
