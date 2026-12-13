# Card O54: simulated-annealing draw — brass acceptance scale and chips tray

Owner: qwen. Depends on: O48, O53.

## Goal

Draw the brass acceptance scale at `(1000, 260)` and the refused-climb chips tray beneath it at `(910, 360)–(1090, 412)`: its needle swings to the exact Metropolis probability `metropolisAccept(ΔE, T)` of the latest proposal, a stained `Wash` arc spans `[0, prob]` across the semicircle, and every refused uphill climb adds one iron chip in the tray beneath. Pure module `draw-scale.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 322–326, 363–364 — Composition: "The acceptance scale: a small brass scale at (1000, 260) — when the billet meets an uphill step, the scale's needle swings to the Metropolis probability for that climb at the current heat, and the step is taken if the swing lands inside the stained arc; the refused climbs collect as chips in a tray beneath." Honesty: "the scale's needle equals `metropolisAccept(ΔE, T)` to the pin."
- `src/viz/optimisation/simulated-annealing/model.ts` — `metropolisAccept`, `AnnealingProposal`.
- `src/viz/optimisation/simulated-annealing/Scene.tsx` — `LAYOUT.scale`, `LAYOUT.chipsTray`.

## Files

- Create: `src/viz/optimisation/simulated-annealing/draw-scale.ts`
- Create: `src/viz/optimisation/simulated-annealing/draw-scale.test.ts`
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (draw scale wash + ink and chips tray + probability readout via `engraveText`)

## Interface — `draw-scale.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";

export interface ScaleDrawResult {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly prob: number;
  readonly needleAngle: number; // [-π, 0] across upper semicircle: -π = 0, 0 = 1
  readonly chipCount: number;
}

/** Maps probability p in [0, 1] to upper semicircle angle in [-π, 0]. */
export function scaleNeedleAngle(prob: number): number;

/** Builds B.Ink + stained acceptance-arc Wash for the brass scale and chips tray.
 *  When deltaE and temp are provided, prob = metropolisAccept(deltaE, temp); at strike 0, prob = 0. */
export function buildAcceptanceScale(
  scale: readonly [number, number, number],          // [1000, 260, 120]
  tray: readonly [number, number, number, number],   // [910, 360, 1090, 412]
  deltaE: number | null,
  temp: number,
  refusedCount: number,
): ScaleDrawResult;
```

Details:
- `scaleNeedleAngle(p) = -Math.PI + clamp(p, 0, 1) * Math.PI`.
- Stained acceptance wedge covers `[-π, needleAngle]` using `Wash` (`PIGMENT.optimisation`, `alpha: 0.25`).
- Refused chips are drawn as small deterministic iron rectangles piled neatly inside `tray` (capped visually at 64 chips, exact `chipCount = refusedCount`).
- `Scene.tsx` draws `"Acceptance scale"` above `(1000, 126)` and `"P = 0.XX · R refused"` below the tray via `engraveText` (plain words only).

## Behaviour checklist

- **Refit on resize**: Drawn in world units; follows canvas refit automatically.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: Rebuilt whenever `strikes` or `tStart` changes, each already calling `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/draw-scale.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { metropolisAccept } from "./model";
import { buildAcceptanceScale, scaleNeedleAngle } from "./draw-scale";

const SCALE = [1000, 260, 120] as const;
const TRAY = [910, 360, 1090, 412] as const;

describe("draw-scale", () => {
  it("pins the needle angle to metropolisAccept(dE, T) exactly", () => {
    const pCold = metropolisAccept(0.9, 0.1);
    const pHot = metropolisAccept(0.9, 1.6);
    const cold = buildAcceptanceScale(SCALE, TRAY, 0.9, 0.1, 10);
    const hot = buildAcceptanceScale(SCALE, TRAY, 0.9, 1.6, 4);
    expect(cold.prob).toBeCloseTo(pCold, 12);
    expect(hot.prob).toBeCloseTo(pHot, 12);
    expect(cold.needleAngle).toBeCloseTo(scaleNeedleAngle(pCold), 9);
    expect(hot.needleAngle).toBeCloseTo(scaleNeedleAngle(pHot), 9);
    expect(hot.needleAngle).toBeGreaterThan(cold.needleAngle);
    expect(cold.chipCount).toBe(10);
    expect(cold.ink).toBeTruthy();
    expect(cold.wash).toBeTruthy();
  });

  it("swings all the way to 1 on any downhill move", () => {
    const down = buildAcceptanceScale(SCALE, TRAY, -0.4, 0.1, 0);
    expect(down.prob).toBe(1);
    expect(down.needleAngle).toBeCloseTo(0, 9);
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/draw-scale.ts` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/draw-scale.test.ts` verbatim.
3. Wire `buildAcceptanceScale(LAYOUT.scale, LAYOUT.chipsTray, last?.dE ?? null, curTemp, refusedSoFar)` and `engraveText` labels into `Scene.tsx`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): draw brass acceptance scale and refused-climb chips tray
