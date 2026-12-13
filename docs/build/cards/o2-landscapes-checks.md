# Card O2: the local-search checks — single trap and eight-way global find

Owner: qwen. Depends on: O1.

## Goal

Replace O1's `checks.ts` and `checks.test.ts` stubs with the real gates for the two steps of
`landscapes-and-local-search`. Step 1 checks that a single feeling-walk expedition has spent
its full 180-measure share and ended trapped outside the dashed global ring. Step 2 checks
that the reader raised the expeditions lever to 8 (or any count whose feeling-walk lantern
truly enters the dashed ring at `SCENE_SEED`) and sent them so `firstRingHit` returns a real
entry into the global pit.

## Read

- `docs/lessons/optimisation.md` lines 80–106 — the two steps, starting states and checks.
- `docs/build/cards/o1-landscapes-model.md` — `BUDGET`, `SCENE_SEED`, `GLOBAL_MIN`,
  `firstRingHit`, `runSearch`.
- `src/viz/optimisation/landscapes-and-local-search/model.ts` (whole).

## Files

- Modify: `src/viz/optimisation/landscapes-and-local-search/checks.ts` (replace stub)
- Modify: `src/viz/optimisation/landscapes-and-local-search/checks.test.ts` (replace stub)

## Interface

Pure module: imports only `BUDGET`, `SCENE_SEED`, `firstRingHit` from `./model`. No DOM, no
React, no engine.

```ts
import { BUDGET, SCENE_SEED, firstRingHit } from "./model";

export interface StepStart {
  mode: "hill" | "random";
  restarts: number;
  progress: number;
}

/** Starting state for each of the two steps:
 *  Step 0: one climber on the feeling walk, oil full (progress 0).
 *  Step 1: one climber as step 1 left it (progress 1, trapped). */
export const START: readonly [StepStart, StepStart] = [
  { mode: "hill", restarts: 1, progress: 0 },
  { mode: "hill", restarts: 1, progress: 1 },
];

/** Minimum oil-spend fraction that counts as a finished expedition. */
export const SPENT_TOL = 0.95;

export interface Seen {
  /** Reader sent an expedition by hand (progress reached >= SPENT_TOL). */
  sent: boolean;
  /** Reader raised the expeditions lever to 8 by hand. */
  eightSelected: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { mode: "hill" | "random"; restarts: number; progress: number };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  const { mode, restarts, progress } = i.controls;
  switch (i.step) {
    case 0: {
      // One climber on the feeling walk, full oil spent, trapped outside the global ring.
      if (!i.settled || mode !== "hill" || restarts !== 1 || progress < SPENT_TOL) return false;
      return firstRingHit("hill", 1, BUDGET, SCENE_SEED) === null;
    }
    case 1: {
      // Raised to 8 expeditions on the feeling walk, oil spent, and a lantern truly enters the ring.
      if (!i.settled || mode !== "hill" || restarts < 8 || progress < SPENT_TOL) return false;
      return firstRingHit("hill", restarts, BUDGET, SCENE_SEED) !== null;
    }
    default:
      return false;
  }
}
```

## Tests (copy exactly)

Replace `src/viz/optimisation/landscapes-and-local-search/checks.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { SPENT_TOL, START, checkMet, type CheckInputs, type Seen } from "./checks";
import { BUDGET, SCENE_SEED, firstRingHit } from "./model";

const none: Seen = { sent: false, eightSelected: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("begins step 1 with 1 climber, feeling walk and full oil, and step 2 with oil as left", () => {
    expect(START[0]).toEqual({ mode: "hill", restarts: 1, progress: 0 });
    expect(START[1]).toEqual({ mode: "hill", restarts: 1, progress: 1 });
  });
});

describe("step 1 — one climber gets trapped", () => {
  it("fails at arrival while oil is still full", () => {
    expect(checkMet(at())).toBe(false);
  });

  it("passes once the single climber spends its oil in feeling mode and traps outside the ring", () => {
    expect(
      checkMet(at({ controls: { mode: "hill", restarts: 1, progress: 1 } })),
    ).toBe(true);
    expect(firstRingHit("hill", 1, BUDGET, SCENE_SEED)).toBeNull();
  });

  it("rejects unsettled motion, blind mode, or multiple expeditions", () => {
    expect(
      checkMet(at({ settled: false, controls: { mode: "hill", restarts: 1, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ controls: { mode: "random", restarts: 1, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ controls: { mode: "hill", restarts: 2, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ controls: { mode: "hill", restarts: 1, progress: SPENT_TOL - 0.05 } })),
    ).toBe(false);
  });
});

describe("step 2 — restarts find the global pit", () => {
  it("fails at arrival with only 1 expedition", () => {
    expect(checkMet(at({ step: 1, controls: { ...START[1] } }))).toBe(false);
  });

  it("passes when raised to 8 expeditions and sent, entering the dashed ring on expedition 6", () => {
    expect(
      checkMet(at({ step: 1, controls: { mode: "hill", restarts: 8, progress: 1 } })),
    ).toBe(true);
    const hit = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit?.expedition).toBe(6);
    expect(hit?.measure).toBe(112);
  });

  it("rejects blind mode, fewer than 8 expeditions, or unspent oil", () => {
    expect(
      checkMet(at({ step: 1, controls: { mode: "random", restarts: 8, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 1, controls: { mode: "hill", restarts: 5, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 1, controls: { mode: "hill", restarts: 8, progress: 0.4 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 1, settled: false, controls: { mode: "hill", restarts: 8, progress: 1 } })),
    ).toBe(false);
  });
});

describe("out of range", () => {
  it("returns false for unknown steps", () => {
    expect(checkMet(at({ step: -1, controls: { mode: "hill", restarts: 1, progress: 1 } }))).toBe(false);
    expect(checkMet(at({ step: 2, controls: { mode: "hill", restarts: 8, progress: 1 } }))).toBe(false);
  });
});
```

## Steps

1. Replace `checks.test.ts` with the exact test file above. Run vitest — red against O1's stub.
2. Replace `checks.ts` with the exact interface above. Run vitest — green.
3. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): add local-search step starts and completion checks
