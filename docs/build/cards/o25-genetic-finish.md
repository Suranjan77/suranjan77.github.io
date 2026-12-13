# Card O25: genetic-algorithm finish — register slug, delete form.ts, full build

Owner: qwen. Depends on: O17, O24.

## Goal

Complete the `genetic-algorithm` redesign: register `"genetic-algorithm"` in
`src/viz/plate-lessons.ts` (real work — it is not in the set yet), verify no remaining
importers of `src/viz/optimisation/genetic-algorithm/form.ts` and delete it, add
`finish.test.ts` pinning the end-to-end contract, and run the full test suite, typecheck,
eslint, and `npm run build`.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — `"genetic-algorithm"` is not yet listed.
- `src/viz/registry.tsx` line 58 — routes `"genetic-algorithm"` to `./optimisation/genetic-algorithm/Scene`.
- `docs/build/cards/o15-genetic-model.md` and `docs/build/cards/o16-genetic-checks.md`.

## Files

- Create: `src/viz/optimisation/genetic-algorithm/finish.test.ts`
- Modify: `src/viz/plate-lessons.ts` (append `"genetic-algorithm"` to `plateLessons`)
- Delete: `src/viz/optimisation/genetic-algorithm/form.ts` (after grepping `src/` to confirm zero importers)

## Interface

`finish.test.ts` runs in the default node environment (pure imports only:
`@/viz/plate-lessons`, `./model`, `./checks`) and verifies:
1. `isPlateLesson("genetic-algorithm")` is `true`.
2. Model exports, `START`, and `checkMet` answer together.
3. Over 12 seasons at `σ = 0.25`, `best.loss` drops from `0.5820` to `0.4291` and
   `ringedSpread` drops below `0.25` (passing step 0), while after 8 seasons diversity
   separates cleanly across `σ = 0.02` (`0.0357`), `0.25` (`0.3502`), and `0.85` (`1.0255`).

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { POP_SIZE, RINGED_COUNT, SCENE_SEED, evolveGa, ringedSpread } from "./model";
import { SIGMA_MAX, SIGMA_MIN, START, checkMet } from "./checks";

describe("genetic-algorithm finish", () => {
  it("registers genetic-algorithm as a plate lesson", () => {
    expect(isPlateLesson("genetic-algorithm")).toBe(true);
  });

  it("connects model, starts and checks end to end", () => {
    const none = { lowSeen: false, highSeen: false };
    const g0 = evolveGa(POP_SIZE, 0, 0.25, SCENE_SEED);
    const g12 = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    expect(g0.best.loss).toBeCloseTo(0.582, 3);
    expect(g12.best.loss).toBeCloseTo(0.4291, 3);
    expect(ringedSpread(g12, RINGED_COUNT)).toBeCloseTo(0.1821, 3);

    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: none })).toBe(false);
    expect(
      checkMet({ step: 0, controls: { season: 12, sigma: 0.25 }, settled: true, seen: none }),
    ).toBe(true);

    const low = evolveGa(POP_SIZE, 8, SIGMA_MIN, SCENE_SEED);
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED);
    const high = evolveGa(POP_SIZE, 8, SIGMA_MAX, SCENE_SEED);
    expect(low.diversity).toBeCloseTo(0.0357, 3);
    expect(mid.diversity).toBeCloseTo(0.3502, 3);
    expect(high.diversity).toBeCloseTo(1.0255, 3);
    expect(
      checkMet({ step: 1, controls: START[1], settled: true, seen: { lowSeen: true, highSeen: true } }),
    ).toBe(true);
  });
});
```

## Steps

1. Create `finish.test.ts` verbatim. Run vitest — red because `"genetic-algorithm"` is not
   yet in `src/viz/plate-lessons.ts`.
2. Add `"genetic-algorithm"` to the `plateLessons` set in `src/viz/plate-lessons.ts`.
3. Grep `src/` for `genetic-algorithm/form` or `./form` inside the folder — confirm zero
   remaining importers — then delete `src/viz/optimisation/genetic-algorithm/form.ts`. (No
   `data.ts` exists.)
4. Run CHECK below through `npm run build`.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm src/viz/plate-lessons.ts && npm run build
COMMIT: feat(viz): finish genetic-algorithm plate and register slug
