# Card A5: vectors-and-dot-product — draw the sundial face, fixed rod b, and draggable rod a

Owner: qwen. Depends on: A4.

## Goal

Draw the brass sundial on the left half of the plate: dial face centred at (620, 560) with radius 330, carved hour lines every 15°, an eight-point compass star at the pivot, the fixed east–west rod `b = (2, 0)` reaching (905, 560) engraved *b*, the draggable bronze rod `a` with its picture-native tip handle (`rodA` uses `draw: false`), and the cosine readout beside the dial. Pure geometry in `draw-sundial.ts`, unit-tested in `draw-sundial.test.ts`, wired into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 35–41, 86–89 — sundial coordinates and cosine readout.
- `docs/build/cards/a4-vectors-scene-frame.md` — `LAYOUT.dial`, `ptForRod`, `ctrl`.
- `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx` — where `cut()` and `draw()` live.

## Files

- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-sundial.ts`
- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-sundial.test.ts`
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx`

## Interface

`draw-sundial.ts` exports:

- `DIAL = { cx: 620, cy: 560, r: 330, scale: 142.5, cosAt: [920, 260] as const }`
- `tipOf(angleDeg: number, len: number): [number, number]` — `[DIAL.cx + len * DIAL.scale * Math.cos(angleDeg * DEG), DIAL.cy - len * DIAL.scale * Math.sin(angleDeg * DEG)]`.
- `drawDialFace(ink: B.Ink): void` — outer double ring (`r = 330` and `r = 318`), 24 hour tick lines every 15° (longer at 0°/90°/180°/270°), eight-point compass star at `(620, 560)` (outer 18 px, inner 7 px), and fixed rod `b` from `(620, 560)` to `(905, 560)` with arrowhead.
- `drawRodA(ink: B.Ink, angleDeg: number, len: number, dragging: boolean): void` — shaft from `(620, 560)` to `tipOf(angleDeg, len)` (`w = 2.6`), tip handle ring (`r = dragging ? 13 : 10`) and pivot dot.
- `drawDialLabels(ctx: CanvasRenderingContext2D, angleDeg: number, len: number, cosVal: number): void` — engraves *b* near `(916, 554)`, *a* offset slightly past `tipOf`, and `cos θ = ${cosVal.toFixed(2)}` (or `cos θ = —` if NaN) at `DIAL.cosAt` via `engraveText`.

Scene wiring (`Scene.tsx`):
1. Import `{ drawDialFace, drawRodA, drawDialLabels }` from `./draw-sundial`.
2. In `cut()`, call `drawDialFace(ink)` into the static plate `ink`.
3. Add a dynamic `rodInk: B.Ink | null` rebuilt in `rebuildRod()` whenever `ctrl.angleDeg`, `ctrl.len`, or `rodA.dragging` changes (called on init, `watchRodA`, and `onStep`).
4. In `draw(ctx)`, draw `rodInk?.draw(ctx, Infinity)` and `drawDialLabels(ctx, ctrl.angleDeg, ctrl.len, pair.cosine)`.

## Behaviour checklist

- **Refit on resize**: world-space strokes follow `sheet.layout` automatically; `build()` calls `cut()` to recut the static dial face.
- **Focus-leave stops gestures**: releasing pointer or leaving focus sets `rodA.dragging = false` and shrinks the tip handle back to `r = 10`.
- **`sheet.invalidate()` triggers**: `rodA` drag/key, `onStep`, and `build()` all call `rebuildRod()` and `host.sheet.invalidate()`.

## Tests (copy exactly)

Create `src/viz/linear-algebra/vectors-and-dot-product/draw-sundial.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { DIAL, drawDialFace, drawRodA, tipOf } from "./draw-sundial";

describe("draw-sundial", () => {
  it("places rod b tip at (905, 560) and starting rod a inside the 330 px rim", () => {
    const bTip = tipOf(0, 2);
    expect(bTip[0]).toBeCloseTo(905, 6);
    expect(bTip[1]).toBeCloseTo(560, 6);

    const aStart = tipOf(30, 1.8);
    expect(Math.hypot(aStart[0] - DIAL.cx, aStart[1] - DIAL.cy)).toBeCloseTo(256.5, 6);
    expect(Math.hypot(aStart[0] - DIAL.cx, aStart[1] - DIAL.cy)).toBeLessThan(DIAL.r);

    const aDouble = tipOf(30, 2.0);
    expect(Math.hypot(aDouble[0] - DIAL.cx, aDouble[1] - DIAL.cy)).toBeCloseTo(285, 6);
    expect(Math.hypot(aDouble[0] - DIAL.cx, aDouble[1] - DIAL.cy)).toBeLessThan(DIAL.r);
  });

  it("cuts a deterministic dial face and rod a into B.Ink", () => {
    const face = new B.Ink();
    drawDialFace(face);
    expect(face.count()).toBeGreaterThanOrEqual(28); // 2 rings + 24 ticks + star + rod b

    const r1 = new B.Ink();
    const r2 = new B.Ink();
    drawRodA(r1, 30, 1.8, false);
    drawRodA(r2, 30, 1.8, true);
    expect(r1.count()).toBe(r2.count());
    expect(r1.count()).toBeGreaterThanOrEqual(3);
  });
});
```

## Steps

1. Create `draw-sundial.test.ts` and run `npx vitest run src/viz/linear-algebra/vectors-and-dot-product/draw-sundial.test.ts` (red).
2. Create `draw-sundial.ts` and re-run (green).
3. Wire `draw-sundial` into `Scene.tsx` and run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): draw the sundial face, fixed rod b, and draggable rod a
