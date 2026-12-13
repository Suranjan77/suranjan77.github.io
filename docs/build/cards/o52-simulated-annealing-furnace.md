# Card O52: simulated-annealing draw — the furnace, starting-heat dial and hammer

Owner: qwen. Depends on: O48, O51.

## Goal

Draw the furnace at `(260, 300)` with its picture-native starting-heat dial (`T₀` from `0.1` to `1.6`, paired with `furnace` control's `draw: false`) and warm coal glow Wash, plus the small smith's hammer at `(610, 310)` (paired with `hammer` control's `draw: false`) whose head dips toward the rail as the hold value rises. Pure module `draw-furnace.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 316–318, 333–337 — Composition: "The furnace dial: at (260, 300) a furnace with its starting-heat dial, engraved T₀ from 0.1 to 1.6 — the first heat the billet is raised to before the schedule begins." Control: "strike the rail with the small hammer to propose one more step by hand."
- `src/viz/optimisation/simulated-annealing/Scene.tsx` — `LAYOUT.furnace`, `LAYOUT.hammer`.

## Files

- Create: `src/viz/optimisation/simulated-annealing/draw-furnace.ts`
- Create: `src/viz/optimisation/simulated-annealing/draw-furnace.test.ts`
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (draw furnace wash + ink, hammer ink, and engraved labels via `engraveText`)

## Interface — `draw-furnace.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";

export interface FurnaceDrawResult {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly dialAngle: number;
  readonly hammerTiltRad: number;
}

/** Maps starting heat T0 in [0.1, 1.6] to dial angle in [-3π/4, 3π/4]. */
export function furnaceAngleFor(tStart: number): number;

/** Builds B.Ink + glow Wash for the brick furnace, brass T0 dial + pointer, and small smith's hammer
 *  tilting downward by up to 0.55 rad as hammerPress goes 0 -> 1. */
export function buildFurnaceAndHammer(
  furnace: readonly [number, number, number], // [260, 300, 68]
  hammer: readonly [number, number, number],  // [610, 310, 50]
  tStart: number,
  hammerPress: number,
): FurnaceDrawResult;
```

Details:
- `Scene.tsx` draws `"Furnace T₀"` above `(260, 210)`, `"0.1"` / `"1.6"` at the arc ends, and `"Strike hammer"` below `(610, 384)` via `engraveText` (plain words only).

## Behaviour checklist

- **Refit on resize**: Drawn in world units; `furnace` and `hammer` proxies follow `sheet.layout`.
- **Focus-leave stops gestures**: Handled by `createDial` and `createHold` blur listeners in `Scene.tsx`.
- **Every `sheet.invalidate()` trigger**: Rebuilt on `furnace.onChange` and `hammer.onChange`, both already calling `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/draw-furnace.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildFurnaceAndHammer, furnaceAngleFor } from "./draw-furnace";

describe("draw-furnace", () => {
  it("maps T0 = 0.1..1.6 linearly across [-3π/4, 3π/4]", () => {
    expect(furnaceAngleFor(0.1)).toBeCloseTo((-3 * Math.PI) / 4, 6);
    expect(furnaceAngleFor(0.85)).toBeCloseTo(0, 6);
    expect(furnaceAngleFor(1.6)).toBeCloseTo((3 * Math.PI) / 4, 6);
  });

  it("tilts the hammer downward as press goes from 0 to 1", () => {
    const rest = buildFurnaceAndHammer([260, 300, 68], [610, 310, 50], 0.1, 0);
    const strike = buildFurnaceAndHammer([260, 300, 68], [610, 310, 50], 1.6, 1);
    expect(rest.hammerTiltRad).toBeCloseTo(0, 6);
    expect(strike.hammerTiltRad).toBeCloseTo(0.55, 6);
    expect(strike.ink).toBeTruthy();
    expect(strike.wash).toBeTruthy();
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/draw-furnace.ts` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/draw-furnace.test.ts` verbatim.
3. Wire `buildFurnaceAndHammer(...)` and `engraveText` labels into `Scene.tsx`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): draw furnace dial and smith's hammer for simulated-annealing
