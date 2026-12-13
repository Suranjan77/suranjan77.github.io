# Card O37: particle-swarm draw — the steeple lantern, beam and brass bell

Owner: qwen. Depends on: O33, O36.

## Goal

Draw the steeple at `(1600, 200)` with its lantern casting a soft beam onto the flock's best find `(gx, gy)`, plus the brass bell mounted above it that shows a radiating strike notch on every flight where a bird beats `gLoss`. Pure module `draw-steeple.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 228–231 — Composition: "The steeple lantern: at (1600, 200) a steeple with a lantern whose beam falls wherever the flock's best find stands; wherever any bird beats the flock's record, the lantern's light moves there that instant, and a brass bell above it rings once — struck in the engraving as a radiating notch."
- `src/viz/optimisation/particle-swarm/Scene.tsx` — `LAYOUT.steeple`, `fieldX`, `fieldY`.
- `src/viz/plate/sheet.js` line 28 — `PIGMENT.optimisation` and `PIGMENT.buff`.

## Files

- Create: `src/viz/optimisation/particle-swarm/draw-steeple.ts`
- Create: `src/viz/optimisation/particle-swarm/draw-steeple.test.ts`
- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (draw steeple beam wash + steeple/bell ink)

## Interface — `draw-steeple.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";

export interface SteepleInput {
  readonly steepleAt: readonly [number, number]; // [1600, 200]
  readonly targetX: number;                      // fieldX(state.gx)
  readonly targetY: number;                      // fieldY(state.gy)
  readonly bellRung: boolean;                    // true when trace.improvements.includes(flight)
}

export interface SteepleRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly beamLengthPx: number;
  readonly notchCount: number;
}

/** Builds the steeple spire, lantern housing, brass bell (with 5 radiating strike notches when
 *  bellRung is true, 0 otherwise), target ring at (targetX, targetY), and translucent beam Wash. */
export function buildSteeple(input: SteepleInput): SteepleRender;
```

Details:
- Steeple tower centred at `(1600, 200)` spanning `y 110..330` (clears `LAYOUT.lever` starting at `y = 420` by 90 px and `LAYOUT.fields` right edge `1420` by >120 px).
- Lantern beam is a narrow tapered polygon from the lantern aperture `(1600, 190)` to a 26 px circle around `(targetX, targetY)`, filled with `Wash` (`PIGMENT.buff`, `alpha: 0.22`), plus a crisp double target ring at `(targetX, targetY)`.
- Brass bell sits in the belfry at `(1600, 146)`: when `bellRung` is `true`, draws 5 short radiating strike notches around the bell rim (`notchCount = 5`); when `false`, `notchCount = 0`.

## Behaviour checklist

- **Refit on resize**: Drawn in world units; follows canvas refit automatically.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: Rebuilt whenever `flights`, `lever`, or `horn` changes (each already calls `sheet.invalidate()`).

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/draw-steeple.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_SEED, tracePso } from "./model";
import { buildSteeple } from "./draw-steeple";

const toX = (x: number) => 140 + ((x + 2.5) / 5.0) * 1280;
const toY = (y: number) => 980 - ((y + 2.1) / 4.2) * 860;

describe("draw-steeple", () => {
  it("aims the lantern beam at the flock's exact global best and rings only on record flights", () => {
    const trace = tracePso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    const improveFlight = trace.improvements[0];
    const s = trace.frames[improveFlight];
    const rung = buildSteeple({
      steepleAt: [1600, 200],
      targetX: toX(s.gx),
      targetY: toY(s.gy),
      bellRung: true,
    });
    expect(rung.notchCount).toBe(5);
    expect(rung.beamLengthPx).toBeCloseTo(Math.hypot(toX(s.gx) - 1600, toY(s.gy) - 190), 4);

    const quiet = buildSteeple({
      steepleAt: [1600, 200],
      targetX: toX(s.gx),
      targetY: toY(s.gy),
      bellRung: false,
    });
    expect(quiet.notchCount).toBe(0);
  });
});
```

## Steps

1. Create `src/viz/optimisation/particle-swarm/draw-steeple.ts` per Interface.
2. Create `src/viz/optimisation/particle-swarm/draw-steeple.test.ts` verbatim.
3. Wire `buildSteeple(...)` into `Scene.tsx` (draw beam wash over fields, steeple ink over birds).
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): draw steeple lantern, beam and brass bell for particle-swarm
