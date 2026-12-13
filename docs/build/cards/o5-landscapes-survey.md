# Card O5: the survey sheet — contour hachure relief and fog beyond the lanterns

Owner: qwen. Depends on: O4.

## Goal

Draw the fogbound mountain range as a relief survey sheet filling `[140, 120, 1360, 900]`:
basins and ridges cut as contour hachure sampled honestly from `ruggedLoss(x, y)`, densest
in the deep hollows, with fog laid over everything beyond the active lantern discs (radius
90 world units) as unworked paper with a soft hachure edge. Creates `draw-survey.ts` and
`draw-survey.test.ts` and wires the survey sheet into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 45–51 — survey sheet bounds, relief hachure, fog
  beyond lanterns (radius ≈ 90 world units).
- `docs/build/cards/o4-landscapes-scene-frame.md` — `LAYOUT.survey`, `toSurveyX`, `toSurveyY`.
- `src/viz/optimisation/landscapes-and-local-search/model.ts` — `ruggedLoss`.
- `src/viz/plate/engine/burin.js` lines 1–60 — `B.Ink`, `B.outline`, `B.stroke`.

## Files

- Create: `src/viz/optimisation/landscapes-and-local-search/draw-survey.ts`
- Create: `src/viz/optimisation/landscapes-and-local-search/draw-survey.test.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx`

## Interface

`draw-survey.ts` — pure geometry and `B.Ink` cutting (no DOM, no React, no `Math.random`):

- `SURVEY_BOX = [140, 120, 1360, 900] as const`
- `LANTERN_R = 90` — world-unit radius of each cleared fog disc around a climber.
- `CONTOUR_LEVELS = [0.65, 0.95, 1.25, 1.55, 1.85] as const` — loss thresholds from deepest
  pit (`0.4339`) up to the ridges (`> 2.0`).
- `toSurveyX(x: number): number` — `140 + ((x + 2.5) / 5.0) * 1220`.
- `toSurveyY(y: number): number` — `900 - ((y + 2.1) / 4.2) * 780`.
- `isLitByLanterns(wx: number, wy: number, lanterns: readonly (readonly [number, number])[], r = LANTERN_R): boolean`
  — true iff any lantern centre `[lx, ly]` satisfies `Math.hypot(wx - lx, wy - ly) <= r`.
- `sampleReliefHachures(lanterns: readonly (readonly [number, number])[], cols = 36, rows = 24)`:
  returns an array of `{ x0, y0, x1, y1, weight, lit }` short contour-following hachure
  strokes across `SURVEY_BOX`. Deeper cells (`ruggedLoss < 1.3`) get denser, heavier strokes
  (`weight` up to `1.45`); cells outside every lantern disc are dimmed/thinned to a soft fog
  edge (only boundary strokes within `LANTERN_R + 36` of a lantern or faint grid ticks are
  kept, leaving distant ground as unworked fog paper).
- `drawSurvey(ink: B.Ink, lanterns: readonly (readonly [number, number])[]): void` — cuts the
  survey frame rectangle (`B.outline`), corner tick marks, and the relief hachures from
  `sampleReliefHachures(lanterns)` into `ink`.

Scene wiring (`Scene.tsx`):
- Import `drawSurvey` from `./draw-survey`.
- Rebuild `surveyInk` whenever `ctrl.mode`, `ctrl.restarts`, or `ctrl.progress` changes (via
  the active expedition head positions from `runSearch`), and draw `surveyInk.draw(ctx, Infinity)`
  before later figure layers.

### Behaviour checklist

- **Refit on resize:** `drawSurvey` writes strictly in world coordinates `[140..1360, 120..900]`,
  so `host.sheet` contain-fit scales it cleanly on every resize; `build()` re-cuts `surveyInk`.
- **Focus-leave stops gestures:** no new controls or timers added.
- **`sheet.invalidate()` triggers:** `expeditions.onChange`, `march.onChange`,
  `mode.onChange`, and `host.onStep` rebuild `surveyInk` and call `host.sheet.invalidate()`.

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/draw-survey.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { GLOBAL_MIN } from "./model";
import {
  LANTERN_R,
  SURVEY_BOX,
  drawSurvey,
  isLitByLanterns,
  sampleReliefHachures,
  toSurveyX,
  toSurveyY,
} from "./draw-survey";

describe("draw-survey", () => {
  it("maps domain coordinates into SURVEY_BOX with GLOBAL_MIN at (1079.4, 705)", () => {
    expect(SURVEY_BOX).toEqual([140, 120, 1360, 900]);
    expect(toSurveyX(-2.5)).toBeCloseTo(140, 6);
    expect(toSurveyX(2.5)).toBeCloseTo(1360, 6);
    expect(toSurveyY(-2.1)).toBeCloseTo(900, 6);
    expect(toSurveyY(2.1)).toBeCloseTo(120, 6);
    expect(toSurveyX(GLOBAL_MIN[0])).toBeCloseTo(1079.4, 2);
    expect(toSurveyY(GLOBAL_MIN[1])).toBeCloseTo(705, 2);
  });

  it("clears fog strictly within LANTERN_R = 90 world units of active lanterns", () => {
    expect(LANTERN_R).toBe(90);
    const lantern: [number, number] = [600, 500];
    expect(isLitByLanterns(600, 500, [lantern])).toBe(true);
    expect(isLitByLanterns(690, 500, [lantern])).toBe(true);
    expect(isLitByLanterns(691, 500, [lantern])).toBe(false);
    expect(isLitByLanterns(600, 500, [])).toBe(false);
  });

  it("cuts denser hachures inside lit lanterns than in fog and stays inside SURVEY_BOX", () => {
    const dark = sampleReliefHachures([]);
    const lit = sampleReliefHachures([[1079.4, 705]]);
    expect(lit.filter((s) => s.lit).length).toBeGreaterThan(0);
    expect(dark.filter((s) => s.lit).length).toBe(0);
    expect(lit.length).toBeGreaterThan(dark.length);
    for (const s of lit) {
      expect(s.x0).toBeGreaterThanOrEqual(SURVEY_BOX[0] - 1);
      expect(s.x0).toBeLessThanOrEqual(SURVEY_BOX[2] + 1);
      expect(s.y0).toBeGreaterThanOrEqual(SURVEY_BOX[1] - 1);
      expect(s.y0).toBeLessThanOrEqual(SURVEY_BOX[3] + 1);
    }
  });

  it("cuts deterministic B.Ink entries for a given lantern set", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawSurvey(a, [[1079.4, 705]]);
    drawSurvey(b, [[1079.4, 705]]);
    expect(a.count()).toBeGreaterThan(20);
    expect(b.count()).toBe(a.count());
  });
});
```

## Steps

1. Create `draw-survey.test.ts` verbatim. Run vitest — red.
2. Create `draw-survey.ts` implementing the interface above. Run vitest — green.
3. Wire `drawSurvey` into `Scene.tsx` so `surveyInk` updates with the active lantern heads
   and draws inside `draw()`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): draw relief survey sheet with lantern-cleared fog
