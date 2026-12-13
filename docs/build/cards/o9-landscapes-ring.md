# Card O9: the global ring — dashed basin outline stained on true entry

Owner: qwen. Depends on: O8.

## Goal

Draw the dashed ring around `GLOBAL_MIN` (`(1.35, -1.05)` → world `(1079.4, 705.0)`):
always present as a faint dashed ring from the very first frame (the surveyors know the
deepest basin exists), and stained with a burnt-sienna `Wash` (`PIGMENT.optimisation`,
`#a35a2e`) if and only if an expedition's lantern truly enters the ring (`ringStained` is
true when `hit !== null && Math.round(progress * BUDGET) >= hit.measure`). Creates
`draw-ring.ts` and `draw-ring.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 60–63, 101–103 — dashed ring at deepest basin,
  faint from start, stained only when a track point enters `GLOBAL_MIN`'s basin.
- `docs/build/cards/o1-landscapes-model.md` — `GLOBAL_MIN`, `GLOBAL_RING_RADIUS`, `BUDGET`,
  `firstRingHit`.
- `docs/build/cards/o5-landscapes-survey.md` — `toSurveyX`, `toSurveyY`.

## Files

- Create: `src/viz/optimisation/landscapes-and-local-search/draw-ring.ts`
- Create: `src/viz/optimisation/landscapes-and-local-search/draw-ring.test.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx`

## Interface

`draw-ring.ts` — pure geometry, `B.Ink` dashed ring, and conditional `Wash`:

- `RING_CENTER: readonly [number, number] = [toSurveyX(GLOBAL_MIN[0]), toSurveyY(GLOBAL_MIN[1])]`
  — `[1079.4, 705]`.
- `RING_RX = (GLOBAL_RING_RADIUS / 5.0) * 1220` (`109.8`) and
  `RING_RY = (GLOBAL_RING_RADIUS / 4.2) * 780` (`83.5714...`).
- `RING_DASHES = 24` — number of arc dashes around the ellipse.
- `isRingStained(hit: RingHit | null, progress: number, budget = BUDGET): boolean` —
  returns `hit !== null && Math.round(Math.max(0, Math.min(1, progress)) * budget) >= hit.measure`.
- `drawGlobalRing(ink: B.Ink, wash: Wash, hit: RingHit | null, progress: number): boolean`:
  - Cuts `RING_DASHES` short arc segments around `(RING_CENTER[0], RING_CENTER[1])` with
    radii `(RING_RX, RING_RY)` via `B.stroke`.
  - Computes `stained = isRingStained(hit, progress)`.
  - If `stained`, adds a burnt-sienna `Wash` polygon ellipse (`color: PIGMENT.optimisation`,
    `alpha: 0.24`) and a second inner accent ring of dashes; if not stained, adds no `Wash`.
  - Returns `stained`.

Scene wiring (`Scene.tsx`):
- Import `drawGlobalRing` from `./draw-ring`.
- Build `ringInk` and `ringWash` on state change and draw `ringWash.draw(ctx, Infinity)` and
  `ringInk.draw(ctx, Infinity)` over the survey sheet and under the climbers.

### Behaviour checklist

- **Refit on resize:** world coordinates around `(1079.4, 705)`; `build()` re-cuts `ringInk`
  and `ringWash`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `expeditions.onChange`, `march.onChange`,
  `mode.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/draw-ring.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, firstRingHit } from "./model";
import {
  RING_CENTER,
  RING_DASHES,
  RING_RX,
  RING_RY,
  drawGlobalRing,
  isRingStained,
} from "./draw-ring";

describe("draw-ring", () => {
  it("centres the dashed ring on GLOBAL_MIN in survey coordinates", () => {
    expect(RING_CENTER[0]).toBeCloseTo(1079.4, 2);
    expect(RING_CENTER[1]).toBeCloseTo(705, 2);
    expect(RING_RX).toBeCloseTo(109.8, 2);
    expect(RING_RY).toBeCloseTo(83.57, 2);
  });

  it("never stains when no expedition enters the ring, and stains once measure 112 is reached", () => {
    const hit1 = firstRingHit("hill", 1, BUDGET, SCENE_SEED);
    expect(isRingStained(hit1, 1)).toBe(false);

    const hit8 = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(isRingStained(hit8, 0)).toBe(false);
    expect(isRingStained(hit8, 0.5)).toBe(false);
    expect(isRingStained(hit8, 1)).toBe(true);
  });

  it("cuts the base dashed ring when unstained and adds the inner stained ring when entered", () => {
    const hit8 = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    const inkDry = new B.Ink();
    const washDry = new Wash();
    expect(drawGlobalRing(inkDry, washDry, null, 1)).toBe(false);
    expect(inkDry.count()).toBe(RING_DASHES);

    const inkHit = new B.Ink();
    const washHit = new Wash();
    expect(drawGlobalRing(inkHit, washHit, hit8, 1)).toBe(true);
    expect(inkHit.count()).toBeGreaterThan(RING_DASHES);
  });
});
```

## Steps

1. Create `draw-ring.test.ts` verbatim. Run vitest — red.
2. Create `draw-ring.ts` implementing the interface above. Run vitest — green.
3. Wire `drawGlobalRing` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): draw dashed global ring stained only on true lantern entry
