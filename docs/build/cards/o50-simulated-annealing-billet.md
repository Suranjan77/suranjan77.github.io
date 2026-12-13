# Card O50: simulated-annealing draw — the glowing billet and heat shimmer

Owner: qwen. Depends on: O48, O49.

## Goal

Draw the metal billet riding the cooling rail's groove at `(railX(x), railY(energy(x)) - r)`: its current heat `T` drives both the warm glow Wash (`PIGMENT.optimisation` -> `PIGMENT.buff` when white-hot, fading out when cold) and the number and height of wavy heat-shimmer lines rising above the billet, plus dense hachure shading inside the ball as it cools toward black. Pure module `draw-billet.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 310–312 — Composition: "The billet: a glowing ball riding the groove; its heat drawn as hachure density in the glow and a shimmer of heat lines above it — white-hot for frequent vaults, dull red as the bench cools, black when the schedule ends."
- `src/viz/optimisation/simulated-annealing/model.ts` — `energy(x)`.
- `src/viz/optimisation/simulated-annealing/Scene.tsx` — `railX`, `railY`.

## Files

- Create: `src/viz/optimisation/simulated-annealing/draw-billet.ts`
- Create: `src/viz/optimisation/simulated-annealing/draw-billet.test.ts`
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (rebuild billet ink + wash on step/tStart changes; draw on top of rail and trail)

## Interface — `draw-billet.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";

export const BILLET_RADIUS = 16;

export interface BilletRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly cx: number;
  readonly cy: number;
  readonly heat: number;       // normalized [0, 1] from temp / 1.6
  readonly shimmerCount: number;
}

/** Normalizes temperature T in [0.01, 1.6] to heat in [0, 1]. */
export function billetHeat(temp: number): number;

/** Builds the billet ball resting on the groove at x, its heat hachure (denser when cold, open
 *  white-hot core when hot), shimmer lines above it, and warm glow Wash. */
export function buildBillet(
  x: number,
  temp: number,
  toX: (x: number) => number,
  toY: (e: number) => number,
): BilletRender;
```

Details:
- `cy = toY(energy(x)) - BILLET_RADIUS` so the ball's bottom tangent rests cleanly on the groove.
- `heat = clamp((temp - 0.01) / (1.6 - 0.01), 0, 1)`.
- `shimmerCount = Math.round(heat * 5)` (0 shimmer lines when cold at `T ≤ 0.1`, up to 5 wavy heat lines rising 18..46 px above the billet when white-hot at `T = 1.6`).
- Warm glow `Wash` uses `PIGMENT.optimisation` with `alpha = 0.04 + 0.32 * heat` (and outer halo when `heat > 0.5`).

## Behaviour checklist

- **Refit on resize**: Drawn in world units; follows canvas refit automatically.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: Rebuilt when `furnace`, `hammer`, or `drip` updates `strikes` or `tStart`, each of which already calls `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/draw-billet.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { SA_DEEP_X, SA_START_X, energy } from "./model";
import { BILLET_RADIUS, billetHeat, buildBillet } from "./draw-billet";

const toX = (x: number) => 160 + ((x + 3.0) / 6.0) * 1600;
const toY = (e: number) => 760 - ((e - 0.1) / 2.7) * 200;

describe("draw-billet", () => {
  it("rests tangent to the groove and increases shimmer count with heat", () => {
    const cold = buildBillet(SA_START_X, 0.05, toX, toY);
    const hot = buildBillet(SA_DEEP_X, 1.6, toX, toY);
    expect(cold.cy).toBeCloseTo(toY(energy(SA_START_X)) - BILLET_RADIUS, 6);
    expect(hot.cy).toBeCloseTo(toY(energy(SA_DEEP_X)) - BILLET_RADIUS, 6);
    expect(billetHeat(1.6)).toBeCloseTo(1, 6);
    expect(billetHeat(0.01)).toBeCloseTo(0, 6);
    expect(cold.shimmerCount).toBe(0);
    expect(hot.shimmerCount).toBe(5);
    expect(hot.ink).toBeTruthy();
    expect(hot.wash).toBeTruthy();
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/draw-billet.ts` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/draw-billet.test.ts` verbatim.
3. Wire `buildBillet(...)` into `Scene.tsx`, drawing `billet.wash.draw(ctx, Infinity)` then `billet.ink.draw(ctx, Infinity)` over the rail.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): draw glowing billet and heat shimmer on the cooling rail
