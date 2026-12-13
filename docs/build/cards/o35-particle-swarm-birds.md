# Card O35: particle-swarm draw — twenty-four birds, flight tails and speed rule

Owner: qwen. Depends on: O33, O34.

## Goal

Draw the twenty-four birds over the fields as small winged silhouettes with swelling flight-line tails whose length and weight reflect each bird's exact speed (clamped at `PSO_MAX_SPEED = 0.65`), plus the speed rule along the top edge of the fields (`LAYOUT.speedRule`) showing the maximum allowed tail length. Pure module `draw-birds.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 221–224 — Composition: "The birds: twenty-four comets over the fields, each a bird with a flight-line tail — the tail's length and stain the bird's speed, clamped at the sheet's speed rule engraved along the top edge; no bird may fly faster than the rule allows."
- `src/viz/optimisation/particle-swarm/model.ts` — `SwarmParticle`, `PSO_MAX_SPEED`.
- `src/viz/optimisation/particle-swarm/Scene.tsx` — `LAYOUT.speedRule`, `fieldX`, `fieldY`.

## Files

- Create: `src/viz/optimisation/particle-swarm/draw-birds.ts`
- Create: `src/viz/optimisation/particle-swarm/draw-birds.test.ts`
- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (rebuild birds ink when flight/w/c2 changes; draw over fields)

## Interface — `draw-birds.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";
import type { SwarmParticle } from "./model";

export const MAX_TAIL_PX = 84; // world-px length representing PSO_MAX_SPEED = 0.65

export interface BirdGeometry {
  readonly x: number;
  readonly y: number;
  readonly tailX: number;
  readonly tailY: number;
  readonly speed: number;
  readonly tailPx: number;
}

/** Computes world coordinates and clamped tail endpoint for one bird. */
export function birdGeometry(
  p: SwarmParticle,
  toX: (x: number) => number,
  toY: (y: number) => number,
): BirdGeometry;

/** Builds a B.Ink containing all 24 birds (winged body + swelling tail stroke) and the top speed rule
 *  bar of exact length MAX_TAIL_PX. */
export function buildBirdsInk(
  particles: readonly SwarmParticle[],
  toX: (x: number) => number,
  toY: (y: number) => number,
  speedRuleRect: readonly [number, number, number, number],
  activeBirdIndex: number | null,
): B.Ink;
```

Details:
- `speed = Math.hypot(p.vx, p.vy)`, `clamped = Math.min(speed, 0.65)`, `tailPx = (clamped / 0.65) * MAX_TAIL_PX`.
- Tail points backward opposite velocity `(vx, vy)` in screen space (`dx = toX(p.x + p.vx) - x`, `dy = toY(p.y + p.vy) - y`, normalised and scaled by `-tailPx`).
- Speed rule along `speedRuleRect` draws a crisp horizontal scale segment of exact length `MAX_TAIL_PX` with end ticks and label `"Max speed 0.65"` drawn via `engraveText` in `Scene.tsx` (no forbidden words like "ruler" or "mark" in canvas text!).
- When `activeBirdIndex` matches a bird, its silhouette and tail are drawn slightly heavier (`w: 2.6` vs `1.6`).

## Behaviour checklist

- **Refit on resize**: Drawn in world units; follows canvas refit automatically.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: Rebuilt when `flights`, `lever`, `horn`, or `loupe` changes, each of which already calls `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/draw-birds.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_MAX_SPEED, PSO_SEED, runPso } from "./model";
import { MAX_TAIL_PX, birdGeometry, buildBirdsInk } from "./draw-birds";

const toX = (x: number) => 140 + ((x + 2.5) / 5.0) * 1280;
const toY = (y: number) => 980 - ((y + 2.1) / 4.2) * 860;

describe("draw-birds", () => {
  it("never draws a tail longer than MAX_TAIL_PX across a full run", () => {
    const state = runPso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(state.particles).toHaveLength(24);
    for (const p of state.particles) {
      const g = birdGeometry(p, toX, toY);
      expect(g.speed).toBeLessThanOrEqual(PSO_MAX_SPEED + 1e-12);
      expect(g.tailPx).toBeLessThanOrEqual(MAX_TAIL_PX + 1e-9);
      expect(Math.hypot(g.tailX - g.x, g.tailY - g.y)).toBeCloseTo(g.tailPx, 6);
    }
  });

  it("shortens tails as the flock settles by flight 60", () => {
    const early = runPso(PSO_COUNT, 4, 0.72, PSO_C1, 1.4, PSO_SEED);
    const late = runPso(PSO_COUNT, 60, 0.72, PSO_C1, 1.4, PSO_SEED);
    const avgEarly = early.particles.reduce((s, p) => s + birdGeometry(p, toX, toY).tailPx, 0) / 24;
    const avgLate = late.particles.reduce((s, p) => s + birdGeometry(p, toX, toY).tailPx, 0) / 24;
    expect(avgLate).toBeLessThan(avgEarly * 0.25);
  });

  it("builds a B.Ink for all 24 birds and the speed rule", () => {
    const state = runPso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    const ink = buildBirdsInk(state.particles, toX, toY, [140, 102, 540, 114], 0);
    expect(ink).toBeTruthy();
  });
});
```

## Steps

1. Create `src/viz/optimisation/particle-swarm/draw-birds.ts` per Interface.
2. Create `src/viz/optimisation/particle-swarm/draw-birds.test.ts` verbatim.
3. Wire `buildBirdsInk(...)` into `Scene.tsx`, rebuilding on flight/lever/horn/loupe changes and drawing `"Max speed 0.65"` via `engraveText` beside `LAYOUT.speedRule`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): draw twenty-four birds, flight tails and speed rule
