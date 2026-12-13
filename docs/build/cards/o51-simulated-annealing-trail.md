# Card O51: simulated-annealing draw — the scored heat trail and refusal notches

Owner: qwen. Depends on: O48, O50.

## Goal

Draw the scored trail along the cooling rail up to the current strike count: every accepted proposal cuts a scored notch and short hop arc along the groove, and every refused uphill climb cuts a small crossed notch at the proposed landing point so the reader can read the history of vaults and refusals directly on the iron rail. Pure module `draw-trail.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 313–315 — Composition: "The heat trail: behind the billet the rail keeps a scored trail — each accepted step a scored notch, each refused uphill vault a small crossed notch; the trail is the trace, readable flight by flight."
- `src/viz/optimisation/simulated-annealing/model.ts` — `AnnealingProposal`, `energy`.
- `src/viz/optimisation/simulated-annealing/Scene.tsx` — `railX`, `railY`.

## Files

- Create: `src/viz/optimisation/simulated-annealing/draw-trail.ts`
- Create: `src/viz/optimisation/simulated-annealing/draw-trail.test.ts`
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (draw trail ink between rail and billet)

## Interface — `draw-trail.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";
import type { AnnealingProposal } from "./model";

export interface TrailRender {
  readonly ink: B.Ink;
  readonly acceptedCount: number;
  readonly refusedCount: number;
  readonly ridgeVaultCount: number;
}

/** Builds B.Ink for proposals[0..strikes - 1]:
 *  - accepted step: a short vertical scored notch on the groove at toX plus a low hop arc from
 *    fromX to toX (higher arc when crossedRidge is true);
 *  - refused uphill step: a small X-crossed notch above the groove at toX. */
export function buildTrailInk(
  proposals: readonly AnnealingProposal[],
  strikes: number,
  toX: (x: number) => number,
  toY: (e: number) => number,
): TrailRender;
```

## Behaviour checklist

- **Refit on resize**: Drawn in world units; follows canvas refit automatically.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: Rebuilt on `strikes` or `tStart` change, each already calling `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/draw-trail.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { SA_COOLING, SA_SEED, SA_STEPS, runAnnealingDetailed } from "./model";
import { buildTrailInk } from "./draw-trail";

const toX = (x: number) => 160 + ((x + 3.0) / 6.0) * 1600;
const toY = (e: number) => 760 - ((e - 0.1) / 2.7) * 200;

describe("draw-trail", () => {
  it("counts accepted, refused and ridge-vault notches exactly for cold and hot runs", () => {
    const cold = runAnnealingDetailed(20, 0.1, SA_COOLING, SA_SEED);
    const coldTrail = buildTrailInk(cold.proposals, 20, toX, toY);
    expect(coldTrail.acceptedCount).toBe(10);
    expect(coldTrail.refusedCount).toBe(10);
    expect(coldTrail.ridgeVaultCount).toBe(0);

    const hot = runAnnealingDetailed(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    const hotTrail = buildTrailInk(hot.proposals, SA_STEPS, toX, toY);
    expect(hotTrail.acceptedCount).toBe(56);
    expect(hotTrail.refusedCount).toBe(64);
    expect(hotTrail.ridgeVaultCount).toBe(3);
    expect(hotTrail.ink).toBeTruthy();
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/draw-trail.ts` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/draw-trail.test.ts` verbatim.
3. Wire `buildTrailInk(trace.proposals, strikes, railX, railY)` into `Scene.tsx` and draw between rail and billet.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): draw scored heat trail and refused-climb notches
