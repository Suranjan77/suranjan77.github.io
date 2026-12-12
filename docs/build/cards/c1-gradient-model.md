# Card C1: the gradients model — hill country, needle, climb

Owner: qwen. Depends on: K6.

## Goal

Replace the old three-surface model with the design's single closed-form hill country
and the four functions the plate needs — `f`, `grad`, `contourLevels`, `climb` — pinned
to the numbers the tests demand: f(1, −1) = 4 (the summit), f(−1, 1) = −4 (the pit),
|∇f| < 1e-6 at the saddles, and the climb along u = ∇f equal to |∇f|. This card also
replaces `Scene.tsx` with the p1 stub: the old Scene imports the old model API and
`./form`, and cannot compile against the new one. `form.ts` imports six of the names
this rewrite kills (`contourDirection`, `directionalDerivative`, `steepestPath`,
`surfaces`, `unit`, `SurfaceId`), and `tsconfig` type-checks every `.ts` under `src/`,
so this card deletes it — a plan amendment; the finish card's delete becomes a no-op.
C2 and C4 supersede the stubs.

## Read

- `docs/lessons/calculus.md` lines 25–123 (the whole gradients section: the subject,
  the five steps, and the Honesty pins — function names, defaults, and the numbers this
  card tests: the exact summit and pit, the exact saddles, the march grid).
- `src/viz/calculus/gradients/model.ts` lines 1–69 (what is replaced: `bowl`,
  `surfaces`, `surfaceIds`, `unit`, `directionalDerivative`, `contourDirection`,
  `steepestPath`, `slice` all vanish; the new model exports none of the old names).
- `src/viz/calculus/gradients/Scene.tsx` lines 1–19 (the old Scene: `./form` at line 8
  and the old model names at line 9 — both disappear with the stub; default export
  `GradientsScene`).
- `src/viz/registry.tsx` line 26 (`"gradients"` dynamically imports
  `./calculus/gradients/Scene` — the stub keeps the default export so this stays green).
- `src/viz/calculus/gradients/form.ts` line 13 — imports `contourDirection`,
  `directionalDerivative`, `steepestPath`, `surfaces`, `unit`, `SurfaceId` from
  `./model`; all six die with the rewrite, so the file dies with them.
- `docs/build/cards/p1-bayes-model.md` (the model-card pattern this card follows,
  including the stub Scene's shape: it imports nothing from the model and draws the
  empty sheet with its border and running head only).

## Files

- Modify: `src/viz/calculus/gradients/model.ts` (replace whole file)
- Modify: `src/viz/calculus/gradients/model.test.ts` (replace whole file)
- Modify: `src/viz/calculus/gradients/Scene.tsx` (p1-style stub; C4 replaces it)
- Create: `src/viz/calculus/gradients/checks.ts` (stub; C2 replaces it)
- Create: `src/viz/calculus/gradients/checks.test.ts` (stub; C2 replaces it)
- Delete: `src/viz/calculus/gradients/form.ts` (imports six of the killed exports; amendment above)

## Interface

### `model.ts` — pure maths, no imports

Pinned exactly:

- `export type Vec = readonly [number, number]`
- `export interface Pt { x: number; y: number }`
- `export const WINDOW = { x0: -2.2, x1: 2.2, y0: -1.45, y1: 1.45 } as const`
  — the math window the map sheet shows: 4.4 wide by 2.9 tall, aspect ≈ 1.517
  against the sheet's 1080 × 710 (≈ 1.521). Close enough that C4 can draw the
  ground with one uniform scale; the ~0.3% remainder is absorbed invisibly.
- `export const f = (x: number, y: number): number => -x ** 3 + 3 * x + y ** 3 - 3 * y`
  — the hill country itself: two cubic ridges in x and y, separable, smooth
  everywhere. Summit (1, −1) at height 4; pit (−1, 1) at height −4; saddles
  (±1, ±1) at height 0.
- `export const grad = (x: number, y: number): Vec => [-3 * x * x + 3, 3 * y * y - 3]`
  — exact derivatives: ∂f/∂x = −3x² + 3, ∂f/∂y = 3y² − 3.
- `export const climb = (x: number, y: number, u: Vec): number`
  — the climb along direction u at (x, y): the directional derivative ∇f · û,
  a signed scalar, **normalising u internally**:
  `const g = grad(x, y); const n = Math.hypot(u[0], u[1]); if (n < 1e-12) return 0;`
  `return (g[0] * u[0] + g[1] * u[1]) / n;` — the arm's direction only picks
  which way to look; the ground decides how steep it is. Feeding it ∇f itself
  must return |∇f|, not |∇f|².
- `export interface Level { id: number; height: number; loops: number[][] }`
  — one contour: its height and its polylines, each a flat list of
  `[x, y]` math coordinates; `id` numbers the levels 0, 1, 2, … in ascending
  order. At height 0 the loops pass exactly through the four flat critical
  points; the tests never rely on loop topology.
- `export const contourLevels = (step: number): Level[]` — marching squares over
  the grid below; levels are the multiples of `step` strictly inside (−4, 4),
  ascending — the summit and pit heights ±4 are single flat points with no loop,
  so they are excluded. The grid is pinned: `xs` from WINDOW.x0 to WINDOW.x1 in
  200 columns, `ys` from WINDOW.y0 to WINDOW.y1 in 132 rows (199 × 131 cells,
  cell ≈ 0.022 × 0.022 — well under a millimetre on the sheet). Standard 16-case
  marching squares with linear interpolation on each crossed edge; segments are
  chained into loops by matching endpoints within 1e-9. Degenerate cases
  (corner exactly on a level) resolve by the usual "treat equal as above"
  rule; the tests never depend on them.
- `export const CAP = 2` — the needle's length cap in math units: |∇f| can
  reach 8 inside the window, but the drawn needle stops at CAP and the ledger
  always prints the true value (design's capped-needle pin). The model only
  exports the number; the scene applies it.

### The stubs, in full

`Scene.tsx` (p1's shape; C4 replaces this file — it imports nothing from `./model`
or `./checks`; the running head is the plate's, *Uphill*):

```tsx
"use client";

/* Placeholder while the hill country is redrawn — C4 replaces this file.
   It must not import ./checks or ./model: those are being rewritten around it. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function GradientsScene() {
  const lesson = useMemo(() => findLesson("gradients"), []);
  const steps = lesson?.steps ?? [];
  const mount: PlateMount = (host) => {
    let ink: B.Ink | null = null;
    host.ready();
    return {
      build() {
        ink = new B.Ink();
        borderInk(ink, [70, 44, 1850, 1036]);
        ink.instant("main");
        ink.build();
      },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        engraveText(ctx, "Uphill", 960, 100, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Gradients" steps={steps} />;
}
```

`checks.ts` (C2 replaces this file):

```ts
/* Placeholder — C2 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { pin: { x: number; y: number } | null; theta: number | null; seen: Set<number> };
}

export function checkMet(_i: CheckInputs): boolean {
  return false;
}
```

`checks.test.ts` (C2 replaces this file):

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — C2 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("says no to everything until C2 gives it facts", () => {
    const i: CheckInputs = { step: 0, controls: { pin: null, theta: null, seen: new Set() } };
    expect(checkMet(i)).toBe(false);
  });
});
```

## Tests (copy exactly)

Replace `model.test.ts` wholesale with:

```ts
import { describe, expect, it } from "vitest";
import { climb, contourLevels, f, grad } from "./model";

const numericGrad = (x: number, y: number): [number, number] => {
  const h = 1e-5;
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
};

describe("the hill country", () => {
  it("grad matches central differences at five points", () => {
    const points: readonly (readonly [number, number])[] = [
      [0, 0], [1.2, -0.8], [1, -1], [-1, 1], [-2, 1.3],
    ];
    for (const [x, y] of points) {
      const g = grad(x, y);
      const n = numericGrad(x, y);
      expect(Math.abs(g[0] - n[0])).toBeLessThan(1e-4);
      expect(Math.abs(g[1] - n[1])).toBeLessThan(1e-4);
    }
  });

  it("puts the summit at (1, −1) and the pit at (−1, 1)", () => {
    expect(f(1, -1)).toBeCloseTo(4, 12);
    expect(f(-1, 1)).toBeCloseTo(-4, 12);
    expect(Math.hypot(...grad(1, -1))).toBeLessThan(1e-12);
    expect(Math.hypot(...grad(-1, 1))).toBeLessThan(1e-12);
  });

  it("all four critical points are flat — the saddles included", () => {
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      expect(Math.hypot(...grad(x, y))).toBeLessThan(1e-6);
    }
  });

  it("the climb along u = ∇f is |∇f|, and scaling u changes nothing", () => {
    const g = grad(0.5, 0.4);
    expect(Math.abs(climb(0.5, 0.4, g) - Math.hypot(g[0], g[1]))).toBeLessThan(1e-12);
    expect(climb(0.5, 0.4, [2 * g[0], 2 * g[1]])).toBeCloseTo(climb(0.5, 0.4, g), 12);
    // grad(−1.5, −0.6) = [−3.75, −1.92], so due west the climb is 3.75.
    expect(climb(-1.5, -0.6, [-1, 0])).toBeCloseTo(3.75, 12);
  });

  it("every contour vertex sits on its own height", () => {
    const levels = contourLevels(0.5);
    expect(levels.map((l) => l.height)).toEqual([
      -3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5,
    ]);
    for (const level of levels) {
      for (const loop of level.loops) {
        for (const v of loop) {
          expect(Math.abs(f(v[0], v[1]) - level.height)).toBeLessThan(1e-3);
        }
      }
    }
  });
});
```

Why these numbers: central differences at h = 1e-5 err by ~1e-10 on this smooth f, so
1e-4 leaves headroom; all four critical points of f are exactly flat (∇f = [0, 0] at
each — the design's flat-saddle pin); `climb` must normalise u internally, which
feeding it ∇f itself proves (|∇f|, not |∇f|²); marching squares on a 0.022 cell
interpolates heights to ~8e-4 of the true level ((h²/8)·|f″| with |f″| ≤ 13.2), so
1e-3 leaves headroom; the fifteen level heights are exact multiples of 0.5, so
`toEqual` is safe. No test may exceed 200 ms — marching squares on this grid is fast.

## Behaviour checklist

- No behaviour: this card touches no interactive surface. The stub Scene draws a
  static frame; the tests are pure functions.
- Verify with a grep that no file under `src/` still imports `bowl`, `surfaces`,
  `surfaceIds`, `steepestPath`, `directionalDerivative`, `contourDirection`, `slice`,
  `unit` from this folder, or `./form` — the only importers were the old Scene (stubbed
  above) and `form.ts` itself (deleted; it imports six of the killed names and `tsc`
  type-checks every file under `src/`).

## Steps

1. Write the new `model.ts` exactly to the interface above (no imports).
2. Replace `model.test.ts` with the file above. Run
   `npx vitest run src/viz/calculus/gradients/model.test.ts` — green.
3. Replace `Scene.tsx` with the stub above and create the two `checks` stubs. Delete
   `form.ts` — the grep confirms the old Scene was its only importer, and the stub has
   already dropped that import. Run `npx tsc --noEmit -p .` — green.
4. Run the check below, then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients
COMMIT: feat(gradients): closed-form hill country model, stubs replace the old scene