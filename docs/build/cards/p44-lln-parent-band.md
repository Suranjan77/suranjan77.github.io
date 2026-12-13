# Card P44: the parent grain bin and scoop wheel

Owner: qwen. Depends on: P43.

## Goal

Draw the top parent band: the timber grain bin at `(200, 130)–(1150, 400)` filled with a hatched density curve for the active grain, its exact `μ` and `σ` engraved at the right edge (*mean 0.19, spread 0.18* at the exponential), and the scoop wheel at `(1180, 300)` fed by the bin's discharge mouth. Create `draw-parent.ts` and `draw-parent.test.ts`, and wire it into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 220–223 — parent band `(200, 130)–(1150, 400)`, μ and σ engraved at right edge, scoop wheel at `(1180, 300)`.
- `src/viz/probability/lln-and-clt/Scene.tsx` — `LAYOUT.parentBand`, `LAYOUT.scoopWheel`, `grain`, `scoops`, `cut()`, `draw()`.
- `src/viz/probability/lln-and-clt/model.ts` — `parentOf`, `grainSpecs`, `type GrainId`.

## Files

- Create: `src/viz/probability/lln-and-clt/draw-parent.ts`
- Create: `src/viz/probability/lln-and-clt/draw-parent.test.ts`
- Modify: `src/viz/probability/lln-and-clt/Scene.tsx`

## Interface — `draw-parent.ts`

Pure drawing module: cuts strokes and hatching into a `B.Ink`, plus a pure label helper for `engraveText` in `Scene.tsx`. No DOM, no clock.

```ts
import { B } from "@/viz/plate/engine/index.js";
import { grainSpecs, parentOf, type GrainId } from "./model";

export const PARENT_BIN = {
  x0: 200,
  y0: 130,
  x1: 1150,
  y1: 400,
  floorY: 376,
  curveTopY: 165,
  padX: 24,
  wheelCx: 1180,
  wheelCy: 300,
  wheelR: 46,
  paddles: 8,
} as const;

/** Sample N + 1 points along the normalised density curve inside the bin. */
export function parentCurvePoints(id: GrainId, samples = 96): [number, number][] {
  const f = grainSpecs[id].f;
  const raw = Array.from({ length: samples + 1 }, (_, i) => Math.max(0, f(i / samples)));
  const peak = Math.max(1e-9, ...raw);
  const xLo = PARENT_BIN.x0 + PARENT_BIN.padX;
  const spanX = PARENT_BIN.x1 - PARENT_BIN.padX - xLo;
  const spanY = PARENT_BIN.floorY - PARENT_BIN.curveTopY;
  return raw.map((v, i) => [xLo + (i / samples) * spanX, PARENT_BIN.floorY - (v / peak) * spanY]);
}

/** Reader-facing moment summary engraved at the bin's right edge. */
export function parentSummary(id: GrainId): string {
  const p = parentOf(id);
  return `mean ${p.mean.toFixed(2)}, spread ${p.sd.toFixed(2)}`;
}

/** Cut the timber bin, hatched density band, discharge mouth and scoop wheel into `ink`. */
export function drawParentBand(ink: B.Ink, id: GrainId, wheelAngle = 0): void {
  const { x0, y0, x1, y1, floorY, wheelCx, wheelCy, wheelR, paddles } = PARENT_BIN;
  const pts = parentCurvePoints(id);

  // Build closed polygons for every contiguous positive run under the density curve.
  const polys: number[][][] = [];
  let run: number[][] = [];
  for (const [x, y] of pts) {
    if (y < floorY - 0.5) run.push([x, y]);
    else if (run.length) {
      polys.push([[run[0][0], floorY], ...run, [run[run.length - 1][0], floorY]]);
      run = [];
    }
  }
  if (run.length) polys.push([[run[0][0], floorY], ...run, [run[run.length - 1][0], floorY]]);

  // Hatched grain fill and swelling density crest.
  B.hatch(ink, polys, { angle: -0.7, spacing: 5.5, tone: () => 0.48, thr: 0.1, wMax: 0.9, wMin: 0.3, taper: 3, seed: 11 });
  B.stroke(ink, pts, 1.8, { taper: 4, seed: 12 });

  // Timber bin frame (open top, discharge mouth on lower-right wall feeding the scoop wheel).
  B.stroke(ink, [[x0, y0 + 16], [x0, y1], [x1, y1], [x1, 336]], 2.0, { taper: 3 });
  B.stroke(ink, [[x1, y0 + 16], [x1, 268]], 2.0, { taper: 3 });
  B.stroke(ink, [[x0 + 14, floorY], [x1 - 14, floorY]], 1.2, { taper: 2 });
  // Discharge spout lips into the scoop wheel.
  B.stroke(ink, [[x1, 274], [wheelCx - wheelR + 8, 282]], 1.4, { taper: 2 });
  B.stroke(ink, [[x1, 330], [wheelCx - wheelR + 8, 322]], 1.4, { taper: 2 });

  // Scoop wheel: outer rim, inner hub, and 8 radial scoop paddles.
  const ring = (r: number, segs: number): [number, number][] =>
    Array.from({ length: segs }, (_, i) => {
      const a = (i / segs) * Math.PI * 2;
      return [wheelCx + Math.cos(a) * r, wheelCy + Math.sin(a) * r];
    });
  B.outline(ink, ring(wheelR, 36), { w: 1.6 });
  B.outline(ink, ring(12, 20), { w: 1.4 });
  for (let k = 0; k < paddles; k++) {
    const a = wheelAngle + (k / paddles) * Math.PI * 2;
    const xA = wheelCx + Math.cos(a) * 12;
    const yA = wheelCy + Math.sin(a) * 12;
    const xB = wheelCx + Math.cos(a) * (wheelR - 2);
    const yB = wheelCy + Math.sin(a) * (wheelR - 2);
    B.stroke(ink, [[xA, yA], [xB, yB]], 1.3, { taper: 2 });
  }
}
```

## Scene wiring (`Scene.tsx` edits)

1. Import `{ drawParentBand, parentSummary, PARENT_BIN }` from `./draw-parent`.
2. Maintain `let parentInk: B.Ink | null = null;` and helper `rebuildParent()` that creates a new `B.Ink()`, calls `drawParentBand(parentInk, grain, crankIdx * 0.45)`, `parentInk.instant("main")`, and `parentInk.build()`.
3. Call `rebuildParent()` inside `cut()`, inside `host.onStep`, inside `watchCrank` (when `snapped !== crankIdx`), and inside `watchShelf` (when `grain` changes).
4. In `draw(ctx)`: draw `parentInk?.draw(ctx, Infinity);` and engrave `parentSummary(grain)` at `(PARENT_BIN.x1 - 24, PARENT_BIN.y0 + 28)` with `{ font: FONTS.roman, size: 19, italic: true, align: "right" }`.

## Behaviour checklist

- **Refit on resize:** `parentInk` lives in world units; `build()` calls `cut()` which rebuilds it on orientation change.
- **Focus-leave stops gestures:** unchanged from P43 (`window` `blur` releases controls).
- **`sheet.invalidate()` triggers:** `watchCrank`, `watchShelf`, `host.onStep` (every trigger that calls `rebuildParent()` already invalidates the sheet).

## Tests (copy exactly)

Create `src/viz/probability/lln-and-clt/draw-parent.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PARENT_BIN, drawParentBand, parentCurvePoints, parentSummary } from "./draw-parent";

describe("draw-parent", () => {
  it("pins bin and scoop wheel coordinates to the design", () => {
    expect([PARENT_BIN.x0, PARENT_BIN.y0, PARENT_BIN.x1, PARENT_BIN.y1]).toEqual([200, 130, 1150, 400]);
    expect([PARENT_BIN.wheelCx, PARENT_BIN.wheelCy]).toEqual([1180, 300]);
    expect(PARENT_BIN.wheelCx + PARENT_BIN.wheelR).toBeLessThan(1430);
  });

  it("formats the exponential moments as mean 0.19, spread 0.18", () => {
    expect(parentSummary("skewed")).toBe("mean 0.19, spread 0.18");
    expect(parentSummary("uniform")).toBe("mean 0.50, spread 0.29");
    expect(parentSummary("spike")).toBe("mean 0.58, spread 0.01");
  });

  it("keeps every curve point inside the bin floor and top", () => {
    for (const id of ["skewed", "bimodal", "uniform", "spike"] as const) {
      const pts = parentCurvePoints(id);
      expect(pts).toHaveLength(97);
      const minY = Math.min(...pts.map((p) => p[1]));
      const maxY = Math.max(...pts.map((p) => p[1]));
      expect(minY).toBeCloseTo(PARENT_BIN.curveTopY, 6);
      expect(maxY).toBeLessThanOrEqual(PARENT_BIN.floorY + 1e-6);
    }
  });

  it("cuts deterministic strokes for every grain", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawParentBand(a, "skewed", 0);
    drawParentBand(b, "skewed", 0);
    expect(a.count()).toBeGreaterThan(20);
    expect(b.count()).toBe(a.count());
  });
});
```

## Steps

1. Create `draw-parent.test.ts` and run it — red.
2. Create `draw-parent.ts` and re-run `npx vitest run src/viz/probability/lln-and-clt/draw-parent.test.ts` — green.
3. Wire `drawParentBand` and `parentSummary` into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): draw parent grain bin and scoop wheel for lln-and-clt
