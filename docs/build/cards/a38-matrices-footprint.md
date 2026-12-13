# Card A38: the inside-out study — reversed footprint plan

Owner: qwen. Depends on: A37.

## Goal

Draw the inside-out study plan `(1330, 800)–(1660, 980)` beside the bench: a plan view of the
block's base footprint computed by `baseFootprint(A)` with numbered corners `1–4` and directional
edge ticks so orientation reversal is counted, not just coloured. When `det A < 0` (step 5), the
reversed footprint fills with oxide-red `Wash` (`PIGMENT["linear-algebra"]`) and cross-hatching,
and the signed-area readout reports the negative sign (*−1.60 · reversed*). Wire into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 235–237, 272–274 — inside-out study plan `(1330, 800)–(1660, 980)`, far side's footprint, reversal counted not just coloured.
- `docs/build/cards/a30-matrices-model.md` — `baseFootprint`, `matrixForStep`, `det3`, `Mat3`.
- `docs/build/cards/a33-matrices-scene-frame.md` — `LAYOUT.footprint`.

## Files

- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-footprint.ts`
- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-footprint.test.ts`
- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (import `drawFootprint`, recut on step/order change, draw wash + ink + lettering in `draw()`)

## Interface

`draw-footprint.ts` — pure drawing module (imports `B`, `Wash`, `engraveText`, `FONTS` from `@/viz/plate/engine/index.js`, `PIGMENT` from `@/viz/plate/sheet.js`, and `baseFootprint`, `type Mat3` from `./model`):

- `export const PLAN = { x0: 1330, y0: 800, x1: 1660, y1: 980, ox: 1455, oy: 895, scale: 42 } as const;`
- `export function planPolygon(m: Mat3): { pts: [number, number][]; signedArea: number; reversed: boolean }` — maps `baseFootprint(m).points` into the plan box via `[PLAN.ox + x * PLAN.scale, PLAN.oy - z * PLAN.scale]`, keeping all points strictly inside `[PLAN.x0 + 8, PLAN.x1 - 8] × [PLAN.y0 + 8, PLAN.y1 - 8]` for every lesson matrix.
- `export function drawFootprintInk(ink: B.Ink, m: Mat3): void` — draws the plan frame `[1330, 800, 1660, 980]`, light crosshair axes through `(PLAN.ox, PLAN.oy)`, the footprint polygon outline (`w: 1.8`), small direction chevrons at each edge midpoint showing vertex winding `1 → 2 → 3 → 4`, and diagonal hatching inside the polygon (denser cross-hatch when `reversed`).
- `export function drawFootprintOverlay(ctx: CanvasRenderingContext2D, m: Mat3): void` — when `reversed` is true, paints an oxide-red `Wash` (`PIGMENT["linear-algebra"]`, `alpha: 0.28`) over the polygon before ink; writes corner numbers `1, 2, 3, 4` and the plan caption (`"base footprint: +1.00"` or `"far-side footprint: −1.60 (reversed)"`) via `engraveText` (`FONTS.roman` / `FONTS.italic`, size `15`).

Exact `Scene.tsx` edits:
1. Import `{ drawFootprintInk, drawFootprintOverlay } from "./draw-footprint";`.
2. Add `planInk: B.Ink | null = null` and `recutPlan()` called on mount, in `watchOrder`, and in `host.onStep`.
3. In `draw(ctx)`, call `drawFootprintOverlay(ctx, A)` and `planInk?.draw(ctx, Infinity)`.

## Behaviour checklist

- **Refit on resize**: world coordinates only; scales cleanly with `sheet.layout`.
- **Focus-leave stops gestures**: no gesture handlers; read-only study plan.
- **`sheet.invalidate()` triggers**: `host.onStep` and `orderToggle.onChange` (both already invalidate in A33).

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/draw-footprint.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { FLATTENED3, I3, INSIDE_OUT3, STRETCH3 } from "./model";
import { PLAN, drawFootprintInk, planPolygon } from "./draw-footprint";

describe("draw-footprint", () => {
  it("keeps every lesson matrix's footprint inside the (1330, 800)–(1660, 980) plan box", () => {
    expect([PLAN.x0, PLAN.y0, PLAN.x1, PLAN.y1]).toEqual([1330, 800, 1660, 980]);
    for (const m of [I3, STRETCH3, FLATTENED3, INSIDE_OUT3]) {
      const { pts } = planPolygon(m);
      expect(pts).toHaveLength(4);
      for (const [x, y] of pts) {
        expect(x).toBeGreaterThanOrEqual(PLAN.x0);
        expect(x).toBeLessThanOrEqual(PLAN.x1);
        expect(y).toBeGreaterThanOrEqual(PLAN.y0);
        expect(y).toBeLessThanOrEqual(PLAN.y1);
      }
    }
  });

  it("flags INSIDE_OUT3 as reversed with signed area −1.60 and cuts extra cross-hatch", () => {
    const rigid = planPolygon(I3);
    const inside = planPolygon(INSIDE_OUT3);
    expect(rigid.reversed).toBe(false);
    expect(rigid.signedArea).toBeCloseTo(1, 12);
    expect(inside.reversed).toBe(true);
    expect(inside.signedArea).toBeCloseTo(-1.6, 12);

    const inkRigid = new B.Ink();
    const inkInside = new B.Ink();
    drawFootprintInk(inkRigid, I3);
    drawFootprintInk(inkInside, INSIDE_OUT3);
    expect(inkRigid.count()).toBeGreaterThan(8);
    expect(inkInside.count()).toBeGreaterThan(inkRigid.count());
  });
});
```

## Steps

1. Create `draw-footprint.test.ts` verbatim; run vitest — red.
2. Create `draw-footprint.ts`; rerun — green.
3. Wire `drawFootprintInk` and `drawFootprintOverlay` into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): draw the inside-out reversed footprint plan
