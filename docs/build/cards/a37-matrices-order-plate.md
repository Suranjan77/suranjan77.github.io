# Card A37: the order swap toggle and the two cradles

Owner: qwen. Depends on: A36.

## Goal

Draw the hinged brass order-swap toggle `(1330, 620)–(1620, 720)` engraved *A·B ⇄ B·A* (the
picture-native drawing for A33's `draw: false` `orderToggle` control) and the two shallow cradles
above it `(1330, 390)–(1780, 595)` holding two small carved solids side by side — the landing
places of the block under `AB` (turn then shear) and `BA` (shear then turn), computed directly
from `AB` and `BA` via `mv3`. Wire into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 231–234, 268–271 — hinged brass toggle `(1330, 620)–(1620, 720)`, *A·B ⇄ B·A*, two carved solids in shallow cradles.
- `docs/build/cards/a30-matrices-model.md` — `AB`, `BA`, `mv3`, `OrderId`.
- `docs/build/cards/a33-matrices-scene-frame.md` — `LAYOUT.orderPlate`, `LAYOUT.cradles`, `orderToggle` option points `[1405, 670]` and `[1545, 670]`.

## Files

- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-order-plate.ts`
- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-order-plate.test.ts`
- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (import `drawOrderPlate`/`drawOrderPlateText`, recut on step/order change, draw in `draw()`)

## Interface

`draw-order-plate.ts` — pure drawing module (imports `B`, `engraveText`, `FONTS` from `@/viz/plate/engine/index.js` and `AB`, `BA`, `mv3`, `type Mat3`, `type OrderId` from `./model`):

- `export const ORDER_BOX = { x0: 1330, y0: 620, x1: 1620, y1: 720, abX: 1405, baX: 1545, cy: 670 } as const;`
- `export const CRADLES = { x0: 1330, y0: 390, x1: 1780, y1: 595, leftCx: 1440, rightCx: 1670, cy: 505, scale: 42 } as const;`
- `export function projectMiniSolid(m: Mat3, cx: number, cy: number, scale = CRADLES.scale): [number, number][]` — transforms the 8 unit-cube corners by `m`, centres around `mv3(m, [0.5, 0.5, 0.5])`, and projects isometrically (`sx = cx + (x - z * 0.6) * scale`, `sy = cy - (y - z * 0.32) * scale`).
- `export function drawOrderPlate(ink: B.Ink, activeOrder: OrderId, step: number): void`:
  - Draws the hinged brass toggle frame `[1330, 620, 1620, 720]` with a central hinge knuckle at `x = 1475`, two leaf recesses centred on `(1405, 670)` (`A·B`) and `(1545, 670)` (`B·A`), and a heavier double outline on whichever leaf is active (heavier still when `step === 4`, lighter when `step !== 4`).
  - Draws the two shallow cradle dishes at `(1440, 505)` and `(1670, 505)` and the 12 edges of each small carved solid (`projectMiniSolid(AB, ...)` on the left, `projectMiniSolid(BA, ...)` on the right) plus subtle parallel hachure strokes across the front face of the active solid.
- `export function drawOrderPlateText(ctx: CanvasRenderingContext2D, activeOrder: OrderId, step: number): void` — draws *"A·B"* at `(1405, 676)`, *"⇄"* at `(1475, 676)`, *"B·A"* at `(1545, 676)`, and cradle captions *"turn, then shear"* `(1440, 582)` and *"shear, then turn"* `(1670, 582)` via `engraveText` (`FONTS.roman` / `FONTS.italic`), bolding the active order when `step === 4`.

Exact `Scene.tsx` edits:
1. Import `{ drawOrderPlate, drawOrderPlateText } from "./draw-order-plate";`.
2. Add `orderInk: B.Ink | null = null` and `recutOrder()` called on mount, in `watchOrder`, and in `host.onStep`.
3. In `draw(ctx)`, draw `orderInk?.draw(ctx, Infinity)` and `drawOrderPlateText(ctx, ctrl.order, host.step)`.

## Behaviour checklist

- **Refit on resize**: world coordinates only; follows `sheet.layout` automatically.
- **Focus-leave stops gestures**: no new gesture handlers; rides A33's `orderToggle` (`createChoice`).
- **`sheet.invalidate()` triggers**: `orderToggle.onChange` and `host.onStep` (both already invalidate in A33).

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/draw-order-plate.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { AB, BA } from "./model";
import { CRADLES, ORDER_BOX, drawOrderPlate, projectMiniSolid } from "./draw-order-plate";

describe("draw-order-plate", () => {
  it("pins the toggle box to the design coordinates and A33's choice anchors", () => {
    expect([ORDER_BOX.x0, ORDER_BOX.y0, ORDER_BOX.x1, ORDER_BOX.y1]).toEqual([1330, 620, 1620, 720]);
    expect([ORDER_BOX.abX, ORDER_BOX.cy]).toEqual([1405, 670]);
    expect([ORDER_BOX.baX, ORDER_BOX.cy]).toEqual([1545, 670]);
  });

  it("projects AB and BA into visibly distinct 2D solids in their cradles", () => {
    const abPts = projectMiniSolid(AB, CRADLES.leftCx, CRADLES.cy);
    const baPts = projectMiniSolid(BA, CRADLES.leftCx, CRADLES.cy);
    expect(abPts).toHaveLength(8);
    expect(baPts).toHaveLength(8);
    // Corner (1,1,1) is index 7 — AB and BA land at different screen offsets
    const diff = Math.hypot(abPts[7][0] - baPts[7][0], abPts[7][1] - baPts[7][1]);
    expect(diff).toBeGreaterThan(8);
  });

  it("cuts the toggle and both cradles deterministically for either order", () => {
    const ab = new B.Ink();
    const ba = new B.Ink();
    drawOrderPlate(ab, "AB", 4);
    drawOrderPlate(ba, "BA", 4);
    expect(ab.count()).toBeGreaterThan(25);
    expect(ba.count()).toBeGreaterThan(25);
  });
});
```

## Steps

1. Create `draw-order-plate.test.ts` verbatim; run vitest — red.
2. Create `draw-order-plate.ts`; rerun — green.
3. Wire `drawOrderPlate` and `drawOrderPlateText` into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): draw the hinged order toggle and two landing cradles
