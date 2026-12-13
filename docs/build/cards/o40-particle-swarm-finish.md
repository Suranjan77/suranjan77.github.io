# Card O40: particle-swarm finish — register slug, remove form.ts, verify build

Owner: qwen. Depends on: O39.

## Goal

Complete the `particle-swarm` copperplate slice: register `"particle-swarm"` in `src/viz/plate-lessons.ts` (it is not yet registered), verify no remaining importers of `src/viz/optimisation/particle-swarm/form.ts` and delete it, add `finish.test.ts` pinning end-to-end registration and model/check agreement, and run the full build.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — `"particle-swarm"` is not yet in `plateLessons`; append it.
- `src/viz/registry.tsx` line 59 — routes `"particle-swarm"` to `./optimisation/particle-swarm/Scene`.
- `docs/build/cards/o30-particle-swarm-model.md`, `o31-particle-swarm-checks.md` — exports and pinned numbers.

## Files

- Create: `src/viz/optimisation/particle-swarm/finish.test.ts`
- Modify: `src/viz/plate-lessons.ts` (append `"particle-swarm"` to `plateLessons`)
- Delete: `src/viz/optimisation/particle-swarm/form.ts` (after verifying zero importers in `src/`)

No `data.ts` exists in this folder.

## Interface — `finish.test.ts`

Pure imports only (`@/viz/plate-lessons`, `./model`, `./checks`, `../landscapes-and-local-search/model`).

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { GLOBAL_MIN } from "../landscapes-and-local-search/model";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_SEED, runPso } from "./model";
import { START, checkMet } from "./checks";

describe("particle-swarm finish", () => {
  it("stands registered as a plate lesson", () => {
    expect(isPlateLesson("particle-swarm")).toBe(true);
  });

  it("joins START, model convergence, and step checks end to end", () => {
    expect(START).toHaveLength(2);
    const converged = runPso(PSO_COUNT, PSO_FLIGHTS, START[0].w, PSO_C1, START[0].c2, PSO_SEED);
    expect(converged.gLoss).toBeCloseTo(0.4282, 3);
    expect(Math.hypot(converged.gx - GLOBAL_MIN[0], converged.gy - GLOBAL_MIN[1])).toBeLessThan(0.1);
    expect(
      checkMet({
        step: 0,
        controls: { w: START[0].w, c2: START[0].c2, flight: PSO_FLIGHTS },
        settled: true,
        seen: { flown: true, tuned: false },
      }),
    ).toBe(true);

    const collapsed = runPso(PSO_COUNT, PSO_FLIGHTS, 0.2, PSO_C1, 2.8, PSO_SEED);
    expect(collapsed.gLoss).toBeCloseTo(1.0604, 3);
    expect(
      checkMet({
        step: 1,
        controls: { w: 0.2, c2: 2.8, flight: PSO_FLIGHTS },
        settled: true,
        seen: { flown: true, tuned: true },
      }),
    ).toBe(true);
  });
});
```

## Steps

1. Create `src/viz/optimisation/particle-swarm/finish.test.ts` verbatim.
2. Add `"particle-swarm"` to `plateLessons` in `src/viz/plate-lessons.ts`.
3. Grep `src/` for any reference to `particle-swarm/form` or `PsoLightForm`; confirm zero importers remain, then delete `src/viz/optimisation/particle-swarm/form.ts`.
4. Run CHECK (includes `npm run build`).

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm src/viz/plate-lessons.ts && npm run build
COMMIT: feat(viz): register particle-swarm plate lesson and remove legacy form
