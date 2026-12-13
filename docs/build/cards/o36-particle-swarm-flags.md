# Card O36: particle-swarm draw — personal flags and tether lines

Owner: qwen. Depends on: O33, O35.

## Goal

Draw the twenty-four personal flags planted at each bird's own richest find `(px, py)`, each tied to its bird `(x, y)` by a fine tether line. When the reader rests the loupe on a bird (`activeBirdIndex !== null`), accentuate that bird's flag, tether line, and previous two flight positions so its personal memory stands out clearly. Pure module `draw-flags.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 225–227, 244–245 — Composition: "The personal flags: at each bird's own richest find so far, a small flag planted — twenty-four flags, each tied to one bird by a fine line; a bird that finds deeper ground replants its own flag, and no one else's." Control: "rest the loupe on any bird to see its own flag-line and its last two flights."
- `src/viz/optimisation/particle-swarm/model.ts` — `SwarmParticle`, `SwarmState`.
- `src/viz/optimisation/particle-swarm/Scene.tsx` — `fieldX`, `fieldY`, `loupe`.

## Files

- Create: `src/viz/optimisation/particle-swarm/draw-flags.ts`
- Create: `src/viz/optimisation/particle-swarm/draw-flags.test.ts`
- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (draw flags ink between fields and birds; pass previous two frames for loupe trail)

## Interface — `draw-flags.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";
import type { SwarmParticle, SwarmState } from "./model";

export interface FlagPin {
  readonly birdIndex: number;
  readonly flagX: number;
  readonly flagY: number;
  readonly birdX: number;
  readonly birdY: number;
  readonly tetherPx: number;
}

/** Projects every bird's personal best (px, py) and current position (x, y) to world pixels. */
export function flagPins(
  particles: readonly SwarmParticle[],
  toX: (x: number) => number,
  toY: (y: number) => number,
): FlagPin[];

/** Builds B.Ink for all 24 flags (staff + pennant), fine tether lines, and when activeBirdIndex
 *  is set, emphasizes that bird's tether and draws its last two flights from prevFrames. */
export function buildFlagsInk(
  current: SwarmState,
  prevFrames: readonly SwarmState[],
  toX: (x: number) => number,
  toY: (y: number) => number,
  activeBirdIndex: number | null,
): B.Ink;
```

Details:
- Each flag is a 14 px vertical staff with a 9 × 6 px triangular pennant at `(flagX, flagY)`.
- Tether line from `(birdX, birdY)` to `(flagX, flagY)` uses fine width `0.7` (or `1.8` when `activeBirdIndex === i`).
- When `activeBirdIndex !== null`, also connects the selected bird's positions across up to 2 prior frames (`prevFrames`) with swelling flight arcs so the loupe reveals its last two flights.

## Behaviour checklist

- **Refit on resize**: Drawn in world units; follows canvas refit automatically.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: Rebuilt on `flights`, `lever`, `horn`, or `loupe` change, each of which calls `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/draw-flags.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_SEED, tracePso } from "./model";
import { buildFlagsInk, flagPins } from "./draw-flags";

const toX = (x: number) => 140 + ((x + 2.5) / 5.0) * 1280;
const toY = (y: number) => 980 - ((y + 2.1) / 4.2) * 860;

describe("draw-flags", () => {
  it("plants one flag per bird at its exact personal best", () => {
    const trace = tracePso(PSO_COUNT, 15, 0.72, PSO_C1, 1.4, PSO_SEED);
    const pins = flagPins(trace.frames[15].particles, toX, toY);
    expect(pins).toHaveLength(24);
    for (let i = 0; i < 24; i++) {
      const p = trace.frames[15].particles[i];
      expect(pins[i].flagX).toBeCloseTo(toX(p.px), 6);
      expect(pins[i].flagY).toBeCloseTo(toY(p.py), 6);
    }
  });

  it("gathers all 24 flags near the lantern by flight 60 under balanced settings", () => {
    const trace = tracePso(PSO_COUNT, 60, 0.72, PSO_C1, 1.4, PSO_SEED);
    const end = trace.frames[60];
    const gx = toX(end.gx);
    const gy = toY(end.gy);
    const pins = flagPins(end.particles, toX, toY);
    for (const pin of pins) {
      expect(Math.hypot(pin.flagX - gx, pin.flagY - gy)).toBeLessThan(12);
    }
  });

  it("builds flags ink with and without a loupe-selected bird", () => {
    const trace = tracePso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(buildFlagsInk(trace.frames[10], [trace.frames[8], trace.frames[9]], toX, toY, null)).toBeTruthy();
    expect(buildFlagsInk(trace.frames[10], [trace.frames[8], trace.frames[9]], toX, toY, 8)).toBeTruthy();
  });
});
```

## Steps

1. Create `src/viz/optimisation/particle-swarm/draw-flags.ts` per Interface.
2. Create `src/viz/optimisation/particle-swarm/draw-flags.test.ts` verbatim.
3. Wire `buildFlagsInk(...)` into `Scene.tsx` and draw before birds.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): draw personal flags, tether lines and loupe trail for particle-swarm
