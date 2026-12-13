# Card A35: the carved ashlar block — 3D burin solid with conserved-count chisel strokes

Owner: qwen. Depends on: A34.

## Goal

Draw the 3D ashlar stone block standing on the bench's swan-neck head `(260, 180, 760, 520)` using
the kit's 3D burin (`src/viz/plate/burin3d.js`). The chisel strokes are cut in object space so
their count never changes across steps: when `|det A|` doubles the strokes spread apart and the
block lightens, when `det A = 0.02` they crowd together and darken, and when `det A < 0` the
back-face material (`flipFacing: true`) switches in with oxide-red wash (`PIGMENT["linear-algebra"]`).
The camera stays at fixed elevation (`0.40 rad`), and the solid rotates with `turnDeg` (`±50°`).

## Read

- `docs/lessons/linear-algebra.md` lines 208–225, 276–280 — ashlar block on swan-neck head, `burin3d.js`, fixed camera elevation, ±50° turn, oxide red when `det A < 0`.
- `src/viz/plate/burin3d.js` lines 1–35, 235–309 — `createBurin`, `burin.material`, `flipFacing`, `burin.view`, `burin.shadow`, `burin.catcher`, `burin.render`, `burin.dispose`.
- `src/viz/linear-algebra/matrices-as-transformations/model.ts` — `Mat3`, `det3`, `mv3`, `matrixForStep`, `MAX_TURN_RAD`.
- `src/viz/plate/sheet.js` — `PIGMENT["linear-algebra"]`.

## Files

- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-block.ts`
- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-block.test.ts`
- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (create block rig when WebGL is available, pose & render in `draw()`, dispose in `dispose()`)

## Interface

`draw-block.ts`:

- Export pure pose helper (tested in node without WebGL):
  - `export const BLOCK_CAM = { elev: 0.4, fov: 24, baseYaw: -0.52, washAlpha: 0.42 } as const;`
  - `export interface BlockPose { readonly yaw: number; readonly offset: readonly [number, number, number]; readonly distance: number; readonly target: readonly [number, number, number]; readonly inverted: boolean; readonly det: number; }`
  - `export function computeBlockPose(A: Mat3, turnDeg: number, viewAspect: number): BlockPose` — transforms the 8 unit-cube corners `[0|1, 0|1, 0|1]` by `A`, finds `cen = mv3(A, [0.5, 0.5, 0.5])` and `minY` so the block rests on `y = 0` (`offset = [-cen[0], -minY, -cen[2]]`), computes `yaw = BLOCK_CAM.baseYaw + (turnDeg * Math.PI) / 180`, frames the transformed block + cast shadow at fixed elevation `BLOCK_CAM.elev` and `BLOCK_CAM.fov`, and sets `inverted = det3(A) < 0`.
- Export `export function createBlockRig(sheet: unknown, viewRect: readonly [number, number, number, number])` — wraps `createBurin(sheet)` (guarding `try { ... } catch` so headless/jsdom tests without WebGL gracefully return `null`):
  - Builds `matOut` (`side: THREE.FrontSide`) and `matIn` (`side: THREE.BackSide, flipFacing: true, wash: PIGMENT["linear-algebra"]`) with object-space 3-family conserved-count `FIELDS` GLSL shader (`period: [0.05, 0.05, 0.062]`, `minSpacing: 5`, `wMax: 1.8`).
  - Builds a unit `BoxGeometry(1, 1, 1)` translated by `(0.5, 0.5, 0.5)` plus shadow map and catcher plane.
  - Exposes `{ update(A: Mat3, turnDeg: number, rect: readonly [number, number, number, number]): void; render(): void; dispose(): void }`.

Exact `Scene.tsx` edits:
1. Import `{ createBlockRig } from "./draw-block";` and `{ matrixForStep } from "./model";`.
2. Inside `mount`, create `const blockRig = createBlockRig(host.sheet, LAYOUT.blockView);`.
3. Inside `draw(ctx)`, before drawing 2D inks, call `if (blockRig) { blockRig.update(matrixForStep(host.step, ctrl.order), ctrl.turnDeg, LAYOUT.blockView); blockRig.render(); }`.
4. Add `dispose() { blockRig?.dispose(); }` to the returned `PlateScene`.

## Behaviour checklist

- **Refit on resize**: `burin.render()` calls `size()` internally using `sheet.layout`; `blockView` is in world units and scales cleanly with `sheet.layout`.
- **Focus-leave stops gestures**: no gesture handlers added; block pose reads `ctrl.turnDeg` and `ctrl.order`.
- **`sheet.invalidate()` triggers**: every change to `ctrl.turnDeg`, `ctrl.order`, or `host.step` already invalidates via A33.

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/draw-block.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { FLATTENED3, I3, INSIDE_OUT3, STRETCH3 } from "./model";
import { BLOCK_CAM, computeBlockPose } from "./draw-block";

describe("draw-block pose math", () => {
  it("keeps fixed camera elevation and shifts yaw linearly with turnDeg", () => {
    const p0 = computeBlockPose(I3, 0, 760 / 520);
    const p30 = computeBlockPose(I3, 30, 760 / 520);
    expect(BLOCK_CAM.elev).toBe(0.4);
    expect(p0.yaw).toBeCloseTo(BLOCK_CAM.baseYaw, 12);
    expect(p30.yaw - p0.yaw).toBeCloseTo((30 * Math.PI) / 180, 12);
    expect(p0.distance).toBeGreaterThan(2);
    expect(p0.inverted).toBe(false);
    expect(p0.det).toBeCloseTo(1, 12);
  });

  it("rests the lowest corner on y = 0 and marks det < 0 as inverted", () => {
    const stretch = computeBlockPose(STRETCH3, 0, 760 / 520);
    const flat = computeBlockPose(FLATTENED3, 0, 760 / 520);
    const inside = computeBlockPose(INSIDE_OUT3, 0, 760 / 520);
    expect(stretch.offset[1]).toBeCloseTo(0, 12);
    expect(stretch.inverted).toBe(false);
    expect(flat.det).toBeCloseTo(0.02, 12);
    expect(flat.inverted).toBe(false);
    expect(inside.det).toBeCloseTo(-2, 12);
    expect(inside.inverted).toBe(true);
  });
});
```

## Steps

1. Create `draw-block.test.ts` verbatim; run vitest — red.
2. Create `draw-block.ts`; rerun — green.
3. Wire `createBlockRig` into `Scene.tsx` (making sure `Scene.test.tsx` in jsdom stays green when WebGL is absent).
4. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): render the 3D ashlar block with conserved-count burin3d hatching
