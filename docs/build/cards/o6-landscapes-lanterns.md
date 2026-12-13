# Card O6: climber and lantern — lit discs, chalk tracks and refused ticks

Owner: qwen. Depends on: O5.

## Goal

Draw each expedition's climber, lantern halo (radius 90 world units), accepted chalk track
stained faintly with `PIGMENT.optimisation` (`#a35a2e`) via `Wash`, and crossed chalk ticks
for refused uphill steps. In blind mode (`"random"`), draw the sampled stops along the
single blind track up to the spent budget fraction; in feeling mode (`"hill"`), draw each
expedition's descending chalk path and its climber figure at the head. Creates
`draw-lanterns.ts` and `draw-lanterns.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 49–53, 97–106 — climber figure, lantern radius 90,
  accepted chalk stained with accent, refused uphill ticks, exact `runSearch` paths.
- `docs/build/cards/o5-landscapes-survey.md` — `LANTERN_R`, `toSurveyX`, `toSurveyY`.
- `src/viz/plate/sheet.js` lines 26–30 — `PIGMENT.optimisation = "#a35a2e"`.

## Files

- Create: `src/viz/optimisation/landscapes-and-local-search/draw-lanterns.ts`
- Create: `src/viz/optimisation/landscapes-and-local-search/draw-lanterns.test.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx`

## Interface

`draw-lanterns.ts` — pure geometry + `B.Ink` / `Wash` helper:

- `visiblePrefix(path: readonly [number, number][], progress: number): [number, number][]` —
  returns at least the starting point (`path.slice(0, Math.max(1, Math.round(path.length * progress)))`)
  clamped to `path.length`, or `[]` if `path` is empty.
- `refusedTickOffsets(head: readonly [number, number], count: number): [number, number][]` —
  deterministic small radial offsets (`14..26` world units around `head`, angled evenly)
  representing refused uphill probes around a stalled climber so each refused probe renders
  as a crisp crossed chalk tick without using `Math.random`.
- `drawLanterns(ink: B.Ink, wash: Wash, run: SearchRun, mode: "hill" | "random", progress: number): [number, number][]`:
  - Maps each expedition's `visiblePrefix(path, progress)` via `toSurveyX` / `toSurveyY`.
  - In `"hill"` mode: strokes the accepted chalk path with `B.stroke(ink, pts, 1.5)`, adds a
    faint burnt-sienna `Wash` polygon ribbon (`color: PIGMENT.optimisation`, `alpha: 0.18`)
    along accepted segments, draws small crossed ticks around the stalled head when
    `progress >= 0.95`, draws the lantern circle (`LANTERN_R = 90` dashed ring) and a small
    climber figure (hat + cloak triangle + lantern dot) at each head.
  - In `"random"` mode: draws faint dot ticks at each sampled stop up to `progress` and
    places the single lantern disc at the current best point found so far.
  - Returns the array of active lantern head world coordinates `[wx, wy][]` (which `Scene.tsx`
    also passes to `drawSurvey`).

Scene wiring (`Scene.tsx`):
- Import `drawLanterns` from `./draw-lanterns` and `Wash` from `@/viz/plate/engine/index.js`.
- On state change, build `lanternInk` and `lanternWash` from `runSearch(ctrl.mode, ctrl.restarts, BUDGET, SCENE_SEED)`,
  pass the returned head coordinates into `drawSurvey`, and draw `lanternWash.draw(ctx, Infinity)`
  before `lanternInk.draw(ctx, Infinity)`.

### Behaviour checklist

- **Refit on resize:** all coordinates are world-space; `build()` re-cuts `lanternInk` and
  `lanternWash`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `expeditions.onChange`, `march.onChange`,
  `mode.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/draw-lanterns.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, runSearch } from "./model";
import { drawLanterns, refusedTickOffsets, visiblePrefix } from "./draw-lanterns";

describe("draw-lanterns", () => {
  it("slices a path cleanly by progress and always keeps the bivouac start", () => {
    const path: [number, number][] = [[0, 0], [0.2, 0.2], [0.4, 0.4], [0.6, 0.6]];
    expect(visiblePrefix(path, 0)).toHaveLength(1);
    expect(visiblePrefix(path, 0.5)).toHaveLength(2);
    expect(visiblePrefix(path, 1)).toHaveLength(4);
    expect(visiblePrefix([], 1)).toEqual([]);
  });

  it("places deterministic refused-step tick offsets around a head", () => {
    const a = refusedTickOffsets([500, 400], 4);
    const b = refusedTickOffsets([500, 400], 4);
    expect(a).toHaveLength(4);
    expect(a).toEqual(b);
    for (const [x, y] of a) {
      const d = Math.hypot(x - 500, y - 400);
      expect(d).toBeGreaterThanOrEqual(12);
      expect(d).toBeLessThanOrEqual(30);
    }
  });

  it("draws 1 lantern head for 1 climber and 8 lantern heads for 8 expeditions", () => {
    const run1 = runSearch("hill", 1, BUDGET, SCENE_SEED);
    const ink1 = new B.Ink();
    const wash1 = new Wash();
    const heads1 = drawLanterns(ink1, wash1, run1, "hill", 1);
    expect(heads1).toHaveLength(1);
    expect(ink1.count()).toBeGreaterThan(5);

    const run8 = runSearch("hill", 8, BUDGET, SCENE_SEED);
    const ink8 = new B.Ink();
    const wash8 = new Wash();
    const heads8 = drawLanterns(ink8, wash8, run8, "hill", 1);
    expect(heads8).toHaveLength(8);
    expect(ink8.count()).toBeGreaterThan(ink1.count());
  });

  it("draws a single lantern head in blind random mode", () => {
    const run = runSearch("random", 1, BUDGET, SCENE_SEED);
    const ink = new B.Ink();
    const wash = new Wash();
    const heads = drawLanterns(ink, wash, run, "random", 1);
    expect(heads).toHaveLength(1);
    expect(ink.count()).toBeGreaterThan(20);
  });
});
```

## Steps

1. Create `draw-lanterns.test.ts` verbatim. Run vitest — red.
2. Create `draw-lanterns.ts` implementing the interface above. Run vitest — green.
3. Wire `drawLanterns` into `Scene.tsx` alongside `drawSurvey`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): draw climbers, lantern discs, chalk tracks and refused ticks
