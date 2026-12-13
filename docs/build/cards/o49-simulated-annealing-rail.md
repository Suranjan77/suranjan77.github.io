# Card O49: simulated-annealing draw — the cooling rail and double-well groove

Owner: qwen. Depends on: O48.

## Goal

Draw the long iron cooling rail across `(160, 560)` to `(1760, 780)` whose upper edge is cut in section as the exact `energy(x)` double well — shallow hollow at `x ≈ -1.65`, ridge at `x ≈ 0`, deep hollow at `x ≈ +1.55` — shaded with hachure into the rail body so the groove's depth reads directly from the metal section. Pure module `draw-rail.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 306–309, 362–363 — Composition: "The cooling rail: an iron rail across the world at (160, 600) to (1760, 780), its groove cut in section as the double well — shallow hollow at x ≈ −1.65, deep hollow at x ≈ +1.55, the ridge between — the groove's profile drawn in hachure, the metal's own depth readable from the section's shading." Honesty: "the groove profile equals `energy(x)` exactly at every drawn point."
- `src/viz/optimisation/simulated-annealing/model.ts` — `energy(x)`.
- `src/viz/optimisation/simulated-annealing/Scene.tsx` — `LAYOUT.rail`, `railX`, `railY`.

## Files

- Create: `src/viz/optimisation/simulated-annealing/draw-rail.ts`
- Create: `src/viz/optimisation/simulated-annealing/draw-rail.test.ts`
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (build static rail ink in `build()`, draw before billet and trail)

## Interface — `draw-rail.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";

export interface RailProfilePoint {
  readonly x: number;
  readonly e: number;
  readonly px: number;
  readonly py: number;
}

/** Samples n + 1 points along x in [-3, 3] using exact energy(x) and maps them via toX/toY. */
export function sampleRailProfile(
  samples: number,
  toX: (x: number) => number,
  toY: (e: number) => number,
): RailProfilePoint[];

/** Builds the static iron cooling-rail B.Ink: heavy grooved top profile, closed iron section down
 *  to bottomY (780), cross-section hachure, and shallow/ridge/deep tick guides. */
export function buildRailInk(
  toX: (x: number) => number,
  toY: (e: number) => number,
  bottomY = 780,
): { ink: B.Ink; profile: RailProfilePoint[] };
```

Details:
- Uses `samples = 120` along `[-3, 3]`, evaluating `energy(x)` directly at every point.
- Closes the polygon from `profile[last]` down to `(toX(3), bottomY)` across to `(toX(-3), bottomY)` and back to `profile[0]`.
- Cuts the groove profile with `B.outline(ink, poly, { w: 2.2 })` and fills the iron section with `B.hatch(ink, [poly], { angle: 0.45, spacing: 7, tone: ... })`.
- `Scene.tsx` adds subtle labels `"Shallow hollow"` near `railX(-1.65), 802` and `"Deep hollow"` near `railX(1.55), 802` via `engraveText` (plain words only).

## Behaviour checklist

- **Refit on resize**: Static world-space ink drawn inside `PlateStage`'s world transform; `build()` runs on mount and orientation flip.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: None added; static rail draws on every existing frame invalidation.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/draw-rail.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { energy } from "./model";
import { buildRailInk, sampleRailProfile } from "./draw-rail";

const toX = (x: number) => 160 + ((x + 3.0) / 6.0) * 1600;
const toY = (e: number) => 760 - ((e - 0.1) / 2.7) * 200;

describe("draw-rail", () => {
  it("matches energy(x) exactly at every sampled groove point", () => {
    const pts = sampleRailProfile(120, toX, toY);
    expect(pts).toHaveLength(121);
    for (const pt of pts) {
      expect(pt.e).toBeCloseTo(energy(pt.x), 12);
      expect(pt.px).toBeCloseTo(toX(pt.x), 9);
      expect(pt.py).toBeCloseTo(toY(pt.e), 9);
    }
  });

  it("builds a closed iron section ink with deep hollow lower on canvas than shallow hollow", () => {
    const built = buildRailInk(toX, toY, 780);
    expect(built.ink).toBeTruthy();
    const left = built.profile.find((p) => Math.abs(p.x + 1.65) < 0.03)!;
    const right = built.profile.find((p) => Math.abs(p.x - 1.55) < 0.03)!;
    expect(right.py).toBeGreaterThan(left.py + 50);
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/draw-rail.ts` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/draw-rail.test.ts` verbatim.
3. Wire `buildRailInk(railX, railY, LAYOUT.rail[3])` into `Scene.tsx`'s `build()` and draw it in `draw()` with hollow labels via `engraveText`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): draw iron cooling rail and double-well groove
