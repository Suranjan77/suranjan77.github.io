# Card O56: simulated-annealing finish — register slug, remove form.ts, verify build

Owner: qwen. Depends on: O55.

## Goal

Complete the `simulated-annealing` copperplate slice: register `"simulated-annealing"` in `src/viz/plate-lessons.ts` (it is not yet registered), verify no remaining importers of `src/viz/optimisation/simulated-annealing/form.ts` and delete it, add `finish.test.ts` pinning end-to-end registration and model/check agreement, and run the full build.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — `"simulated-annealing"` is not yet in `plateLessons`; append it.
- `src/viz/registry.tsx` line 60 — routes `"simulated-annealing"` to `./optimisation/simulated-annealing/Scene`.
- `docs/build/cards/o45-simulated-annealing-model.md`, `o46-simulated-annealing-checks.md` — exports and pinned numbers.

## Files

- Create: `src/viz/optimisation/simulated-annealing/finish.test.ts`
- Modify: `src/viz/plate-lessons.ts` (append `"simulated-annealing"` to `plateLessons`)
- Delete: `src/viz/optimisation/simulated-annealing/form.ts` (after verifying zero importers in `src/`)

No `data.ts` exists in this folder.

## Interface — `finish.test.ts`

Pure imports only (`@/viz/plate-lessons`, `./model`, `./checks`).

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { SA_COOLING, SA_DEEP_X, SA_SEED, SA_START_X, SA_STEPS, energy, runAnnealingDetailed } from "./model";
import { START, checkMet } from "./checks";

describe("simulated-annealing finish", () => {
  it("stands registered as a plate lesson", () => {
    expect(isPlateLesson("simulated-annealing")).toBe(true);
  });

  it("joins START, double-well depths, and both step checks end to end", () => {
    expect(START).toHaveLength(2);
    expect(energy(SA_DEEP_X)).toBeLessThan(energy(SA_START_X));

    const cold = runAnnealingDetailed(20, 0.1, SA_COOLING, SA_SEED);
    expect(cold.ridgeCrossings).toBe(0);
    expect(
      checkMet({
        step: 0,
        controls: { tStart: 0.1, strikes: 20, dripRunning: false },
        settled: true,
        seen: { hammered: true, heated: false, dripped: false },
      }),
    ).toBe(true);

    const hot = runAnnealingDetailed(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    expect(hot.ridgeCrossings).toBe(3);
    expect(hot.xs[SA_STEPS]).toBeCloseTo(1.4702, 3);
    expect(
      checkMet({
        step: 1,
        controls: { tStart: 1.6, strikes: SA_STEPS, dripRunning: false },
        settled: true,
        seen: { hammered: false, heated: true, dripped: true },
      }),
    ).toBe(true);
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/finish.test.ts` verbatim.
2. Add `"simulated-annealing"` to `plateLessons` in `src/viz/plate-lessons.ts`.
3. Grep `src/` for any reference to `simulated-annealing/form` or `AnnealingLightForm`; confirm zero importers remain, then delete `src/viz/optimisation/simulated-annealing/form.ts`.
4. Run CHECK (includes `npm run build`).

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing src/viz/plate-lessons.ts && npm run build
COMMIT: feat(viz): register simulated-annealing plate lesson and remove legacy form
