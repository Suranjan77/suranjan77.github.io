# Card O22: the season crank — 20 seasons along the loom's side rail

Owner: qwen. Depends on: O21.

## Goal

Draw the season crank at the loom's side (`[790, 900]` to `[960, 900]`), backing O18's
`createPathHandle` (`snaps: 21`, `draw: false`): horizontal crank rack with 21 season
notches (`0..20`), a prominent notch at season 12, a brass crank handle centred at the
current season, and plain `"Season N of 20"` lettering via `engraveText`. Creates
`draw-crank.ts` and `draw-crank.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 142–144, 165–171 — crank at the loom's side,
  seasons 0..20, 12-season milestone.
- `docs/build/cards/o18-genetic-scene-frame.md` — `LAYOUT.crankRail` (`[790, 900, 960, 900]`).

## Files

- Create: `src/viz/optimisation/genetic-algorithm/draw-crank.ts`
- Create: `src/viz/optimisation/genetic-algorithm/draw-crank.test.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx`

## Interface

`draw-crank.ts` — pure geometry, `B.Ink` cuts, and `engraveText` labels:

- `CRANK = { x0: 790, x1: 960, y: 900, maxSeason: 20 } as const`
- `crankX(season: number): number` — `790 + (Math.max(0, Math.min(20, season)) / 20) * 170`.
- `drawSeasonCrank(ink: B.Ink, season: number): void`:
  - Cuts the crank rack bar from `(790, 900)` to `(960, 900)`, 21 vertical season ticks
    (with taller ticks at 0, 8, 12, 20), and the crank handle grip (short arm + knob circle)
    at `(crankX(season), 900)`.
- `drawSeasonCrankText(ctx: CanvasRenderingContext2D, season: number): void`:
  - Uses `engraveText` to write `\`Season ${season} of 20\`` above the rail and `"0"`,
    `"12"`, `"20"` beneath the key ticks. No forbidden words.

Scene wiring (`Scene.tsx`):
- Import `drawSeasonCrank`, `drawSeasonCrankText` from `./draw-crank`.
- Cut `crankInk` on `crank.onChange` / `onStep` and draw `crankInk.draw(ctx, Infinity)` +
  `drawSeasonCrankText(ctx, ctrl.season)` inside `draw()`.

### Behaviour checklist

- **Refit on resize:** world coordinates along `[790..960, 900]`; `build()` re-cuts `crankInk`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `crank.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/draw-crank.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CRANK, crankX, drawSeasonCrank } from "./draw-crank";

describe("draw-crank", () => {
  it("maps seasons 0, 12 and 20 cleanly along CRANK rail with clamping", () => {
    expect(crankX(0)).toBe(CRANK.x0);
    expect(crankX(20)).toBe(CRANK.x1);
    expect(crankX(12)).toBeCloseTo(892, 6);
    expect(crankX(-2)).toBe(CRANK.x0);
    expect(crankX(99)).toBe(CRANK.x1);
  });

  it("cuts deterministic rack, ticks and handle entries", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawSeasonCrank(a, 0);
    drawSeasonCrank(b, 12);
    expect(a.count()).toBeGreaterThan(20);
    expect(b.count()).toBe(a.count());
  });
});
```

## Steps

1. Create `draw-crank.test.ts` verbatim. Run vitest — red.
2. Create `draw-crank.ts` implementing the interface above. Run vitest — green.
3. Wire `drawSeasonCrank` and `drawSeasonCrankText` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): draw season crank rail with 20-season notches
