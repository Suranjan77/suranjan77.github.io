# Card O20: the pedigree loom — two parent cards woven into a hatchling card

Owner: qwen. Depends on: O19.

## Goal

Draw the pedigree loom at `[170, 700, 760, 940]`: a timber-framed breeding bench resting in
the chart's lower-left corner carrying two coordinate cards drawn from the top two ringed
parents (`gen.pop[0]` and `gen.pop[1]`), a shuttle crossing from Parent 1's easting column
and Parent 2's northing row, and the resulting hatchling card (`[p1.x, p2.y]` before jitter)
with one column stained from each parent via `Wash`. Creates `draw-loom.ts` and
`draw-loom.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 135–138 — pedigree loom at `(170, 700)` to `(760, 940)`,
  two coordinate cards, shuttle weaving column + row into a hatchling card.
- `docs/build/cards/o18-genetic-scene-frame.md` — `LAYOUT.loom`.

## Files

- Create: `src/viz/optimisation/genetic-algorithm/draw-loom.ts`
- Create: `src/viz/optimisation/genetic-algorithm/draw-loom.test.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx`

## Interface

`draw-loom.ts` — pure geometry, `B.Ink` cuts, `Wash` weave bands, and `engraveText` labels:

- `LOOM_BOX = [170, 700, 760, 940] as const`
- `weavePreview(p1: Individual, p2: Individual)`: returns `{ easting: number; northing: number }`
  equal to `{ easting: p1.x, northing: p2.y }` — exact coordinate crossover taking easting
  from parent 1 and northing from parent 2.
- `drawLoom(ink: B.Ink, wash: Wash, gen: GaGeneration): void`:
  - Cuts the bench outer frame `LOOM_BOX`, three card frames: Parent A (`[195, 745, 345, 905]`),
    Parent B (`[375, 745, 525, 905]`), and Hatchling (`[575, 745, 735, 905]`).
  - Cuts shuttle thread lines from Parent A's easting half and Parent B's northing half into
    the corresponding columns of the Hatchling card.
  - Adds two `Wash` strips on the Hatchling card (`PIGMENT.optimisation` alpha 0.22 on the
    easting half, `PIGMENT.blueGrey` alpha 0.24 on the northing half) showing the visible
    two-parent weave.
- `drawLoomText(ctx: CanvasRenderingContext2D, gen: GaGeneration): void`:
  - Uses `engraveText` to label `"Pedigree Loom"`, `"Parent 1"`, `"Parent 2"`, `"Hatchling"`,
    and the formatted coordinates (`E ...`, `N ...`) on all three cards. No forbidden words.

Scene wiring (`Scene.tsx`):
- Import `drawLoom`, `drawLoomText` from `./draw-loom`.
- Cut `loomInk` and `loomWash` on state change and draw them after the night chart (with a
  clean paper backdrop rect inside `LOOM_BOX` using `PAL.paper` so chart hachures do not
  bleed through the bench).

### Behaviour checklist

- **Refit on resize:** all coordinates live inside `LOOM_BOX`; `build()` re-cuts `loomInk`
  and `loomWash`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `wheel.onChange`, `crank.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/draw-loom.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";
import { LOOM_BOX, drawLoom, weavePreview } from "./draw-loom";

describe("draw-loom", () => {
  it("weaves Parent 1 easting with Parent 2 northing exactly", () => {
    const gen = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const w = weavePreview(gen.pop[0], gen.pop[1]);
    expect(w.easting).toBe(gen.pop[0].x);
    expect(w.northing).toBe(gen.pop[1].y);
  });

  it("anchors the bench at the design's exact coordinates", () => {
    expect(LOOM_BOX).toEqual([170, 700, 760, 940]);
  });

  it("cuts deterministic bench, three cards and shuttle threads", () => {
    const gen = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const a = new B.Ink();
    const b = new B.Ink();
    drawLoom(a, new Wash(), gen);
    drawLoom(b, new Wash(), gen);
    expect(a.count()).toBeGreaterThan(8);
    expect(b.count()).toBe(a.count());
  });
});
```

## Steps

1. Create `draw-loom.test.ts` verbatim. Run vitest — red.
2. Create `draw-loom.ts` implementing the interface above. Run vitest — green.
3. Wire `drawLoom` and `drawLoomText` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): draw pedigree loom weaving two parent coordinate cards
