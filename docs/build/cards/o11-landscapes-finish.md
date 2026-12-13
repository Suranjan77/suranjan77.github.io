# Card O11: local-search finish — register slug, delete form.ts, full build

Owner: qwen. Depends on: O3, O10.

## Goal

Complete the `landscapes-and-local-search` redesign: register `"landscapes-and-local-search"`
in `src/viz/plate-lessons.ts` (real work — it is not in the set yet), verify no remaining
importers of `src/viz/optimisation/landscapes-and-local-search/form.ts` and delete it, add
`finish.test.ts` pinning the end-to-end contract, and run the full test suite, typecheck,
eslint, and `npm run build`.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — `"landscapes-and-local-search"` is not yet listed.
- `src/viz/registry.tsx` line 57 — routes `"landscapes-and-local-search"` to `./optimisation/landscapes-and-local-search/Scene`.
- `docs/build/cards/o1-landscapes-model.md` and `docs/build/cards/o2-landscapes-checks.md`.

## Files

- Create: `src/viz/optimisation/landscapes-and-local-search/finish.test.ts`
- Modify: `src/viz/plate-lessons.ts` (append `"landscapes-and-local-search"` to `plateLessons`)
- Delete: `src/viz/optimisation/landscapes-and-local-search/form.ts` (after grepping `src/` to confirm zero importers)

## Interface

`finish.test.ts` runs in the default node environment (pure imports only:
`@/viz/plate-lessons`, `./model`, `./checks`) and verifies:
1. `isPlateLesson("landscapes-and-local-search")` is `true`.
2. Model exports, `START`, and `checkMet` answer together.
3. At `SCENE_SEED = 7`, 1 climber gets trapped (`bestLoss ≈ 1.1914`, `firstRingHit === null`,
   step 0 met) while 8 expeditions find the global pit on expedition 6 at measure 112
   (`bestLoss ≈ 0.4825`, step 1 met).

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { BUDGET, GLOBAL_MIN, SCENE_SEED, firstRingHit, ruggedLoss, runSearch } from "./model";
import { START, checkMet } from "./checks";

describe("landscapes-and-local-search finish", () => {
  it("registers landscapes-and-local-search as a plate lesson", () => {
    expect(isPlateLesson("landscapes-and-local-search")).toBe(true);
  });

  it("connects model, starts and checks end to end at SCENE_SEED = 7", () => {
    const none = { sent: false, eightSelected: false };
    expect(ruggedLoss(GLOBAL_MIN[0], GLOBAL_MIN[1])).toBeCloseTo(0.4339, 3);

    const single = runSearch("hill", 1, BUDGET, SCENE_SEED);
    expect(single.bestLoss).toBeCloseTo(1.1914, 3);
    expect(firstRingHit("hill", 1, BUDGET, SCENE_SEED)).toBeNull();
    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: none })).toBe(false);
    expect(
      checkMet({ step: 0, controls: { mode: "hill", restarts: 1, progress: 1 }, settled: true, seen: none }),
    ).toBe(true);

    const eight = runSearch("hill", 8, BUDGET, SCENE_SEED);
    expect(eight.bestLoss).toBeCloseTo(0.4825, 3);
    const hit = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit?.expedition).toBe(6);
    expect(hit?.measure).toBe(112);
    expect(
      checkMet({ step: 1, controls: { mode: "hill", restarts: 8, progress: 1 }, settled: true, seen: none }),
    ).toBe(true);
  });
});
```

## Steps

1. Create `finish.test.ts` verbatim. Run vitest — red because `"landscapes-and-local-search"`
   is not yet in `src/viz/plate-lessons.ts`.
2. Add `"landscapes-and-local-search"` to the `plateLessons` set in `src/viz/plate-lessons.ts`.
3. Grep `src/` for `landscapes-and-local-search/form` or `./form` inside the folder — confirm
   zero remaining importers — then delete
   `src/viz/optimisation/landscapes-and-local-search/form.ts`. (No `data.ts` exists.)
4. Run CHECK below through `npm run build`.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search src/viz/plate-lessons.ts && npm run build
COMMIT: feat(viz): finish landscapes-and-local-search plate and register slug
