# Card O53: simulated-annealing draw — the water drip wheel

Owner: qwen. Depends on: O48, O52.

## Goal

Draw the water drip wheel at `(1500, 300)` over the cooling rail's head (paired with `drip` control's `draw: false`): a spoked brass wheel whose angle advances by one notch per cooling step `k`, a spout with a falling water drop when running, and a cooling-ratio readout (`r = 0.97`, current heat `T`). Pure module `draw-drip.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 319–321 — Composition: "The cooling drip: a water drip wheel at (1500, 300) over the rail's head, its rate the cooling ratio — each drip dims the groove's heat engraving one notch on the schedule's steps, T falling geometrically with every strike."
- `src/viz/optimisation/simulated-annealing/Scene.tsx` — `LAYOUT.drip`, `drip` control.

## Files

- Create: `src/viz/optimisation/simulated-annealing/draw-drip.ts`
- Create: `src/viz/optimisation/simulated-annealing/draw-drip.test.ts`
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (draw drip wheel ink + status label via `engraveText`)

## Interface — `draw-drip.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";

export interface DripWheelRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly wheelAngle: number;
  readonly dropVisible: boolean;
}

/** Computes wheel rotation angle for strike count k (12 notches per revolution). */
export function dripWheelAngle(strikes: number): number;

/** Builds B.Ink + subtle blue-grey Wash for the water wheel, spout, falling drop (when running),
 *  and stop/run latch at centre [cx, cy, r]. */
export function buildDripWheel(
  drip: readonly [number, number, number], // [1500, 300, 68]
  strikes: number,
  running: boolean,
): DripWheelRender;
```

Details:
- `dripWheelAngle(strikes) = (strikes * Math.PI) / 6`.
- Uses `PIGMENT.blueGrey` (`alpha: 0.24`) for the water trough and falling droplet when `running` is `true`.
- `Scene.tsx` draws `"Cooling drip · r = 0.97"` above `(1500, 210)` and `"Running"` / `"Stopped"` + `"Heat T = ..."` below `(1500, 396)` via `engraveText` (plain words only).

## Behaviour checklist

- **Refit on resize**: Drawn in world units; `drip` proxy follows `sheet.layout`.
- **Focus-leave stops gestures**: `window` blur in `Scene.tsx` stops the drip wheel.
- **Every `sheet.invalidate()` trigger**: Rebuilt on `drip.onChange`, `hammer` strike, and each drip step tick, all already calling `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/draw-drip.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildDripWheel, dripWheelAngle } from "./draw-drip";

describe("draw-drip", () => {
  it("rotates one notch (π/6) per strike and shows the falling drop only while running", () => {
    expect(dripWheelAngle(0)).toBe(0);
    expect(dripWheelAngle(6)).toBeCloseTo(Math.PI, 6);
    expect(dripWheelAngle(12)).toBeCloseTo(2 * Math.PI, 6);

    const stopped = buildDripWheel([1500, 300, 68], 0, false);
    const running = buildDripWheel([1500, 300, 68], 12, true);
    expect(stopped.dropVisible).toBe(false);
    expect(running.dropVisible).toBe(true);
    expect(running.ink).toBeTruthy();
    expect(running.wash).toBeTruthy();
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/draw-drip.ts` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/draw-drip.test.ts` verbatim.
3. Wire `buildDripWheel(LAYOUT.drip, strikes, dripRunning)` and `engraveText` labels into `Scene.tsx`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): draw water drip wheel for simulated-annealing
