# Card O16: the genetic-algorithm checks — 12-season convergence and scatter extremes

Owner: qwen. Depends on: O15.

## Goal

Replace O15's `checks.ts` and `checks.test.ts` stubs with the real gates for the two steps
of `genetic-algorithm`. Step 1 checks that the reader cranked at least 12 seasons near
`σ = 0.25` so all four ringed elites sit in the same hollow (`ringedSpread < 0.35`). Step 2
checks that the reader witnessed both scatter extremes by hand (low `σ ≤ 0.05` where the
diversity glass runs near-empty `< 0.10`, and high `σ ≥ 0.80` where the glass runs near-full
`> 0.90`, each after at least 8 seasons).

## Read

- `docs/lessons/optimisation.md` lines 162–192 — the two steps, starting states and checks.
- `docs/build/cards/o15-genetic-model.md` — `POP_SIZE`, `SCENE_SEED`, `RINGED_COUNT`,
  `evolveGa`, `ringedSpread`.
- `src/viz/optimisation/genetic-algorithm/model.ts` (whole).

## Files

- Modify: `src/viz/optimisation/genetic-algorithm/checks.ts` (replace stub)
- Modify: `src/viz/optimisation/genetic-algorithm/checks.test.ts` (replace stub)

## Interface

Pure module: imports only `POP_SIZE`, `RINGED_COUNT`, `SCENE_SEED`, `evolveGa`,
`ringedSpread` from `./model`. No DOM, no React, no engine.

```ts
import { POP_SIZE, RINGED_COUNT, SCENE_SEED, evolveGa, ringedSpread } from "./model";

export interface StepStart {
  season: number;
  sigma: number;
}

/** Starting state for each step:
 *  Step 0: 32 stars scattered, season 0, σ = 0.25.
 *  Step 1: flock as step 1 left it, season 12, σ = 0.25. */
export const START: readonly [StepStart, StepStart] = [
  { season: 0, sigma: 0.25 },
  { season: 12, sigma: 0.25 },
];

export const SIGMA_MIN = 0.02;
export const SIGMA_MAX = 0.85;
export const LOW_SIGMA_THR = 0.05;
export const HIGH_SIGMA_THR = 0.8;
export const HOLLOW_SPREAD_TOL = 0.35;

export interface Seen {
  /** Witnessed low mutation (σ <= 0.05) at season >= 8 (diversity glass near-empty). */
  lowSeen: boolean;
  /** Witnessed high mutation (σ >= 0.80) at season >= 8 (diversity glass near-full). */
  highSeen: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { season: number; sigma: number };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  const { season, sigma } = i.controls;
  switch (i.step) {
    case 0: {
      if (!i.settled || season < 12) return false;
      const gen = evolveGa(POP_SIZE, season, sigma, SCENE_SEED);
      return ringedSpread(gen, RINGED_COUNT) <= HOLLOW_SPREAD_TOL;
    }
    case 1: {
      return i.seen.lowSeen && i.seen.highSeen;
    }
    default:
      return false;
  }
}
```

## Tests (copy exactly)

Replace `src/viz/optimisation/genetic-algorithm/checks.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import {
  HOLLOW_SPREAD_TOL,
  SIGMA_MAX,
  SIGMA_MIN,
  START,
  checkMet,
  type CheckInputs,
  type Seen,
} from "./checks";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";

const none: Seen = { lowSeen: false, highSeen: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("begins step 1 at season 0 and step 2 at season 12, both with sigma = 0.25", () => {
    expect(START[0]).toEqual({ season: 0, sigma: 0.25 });
    expect(START[1]).toEqual({ season: 12, sigma: 0.25 });
    expect(SIGMA_MIN).toBe(0.02);
    expect(SIGMA_MAX).toBe(0.85);
  });
});

describe("step 1 — selection pulls toward deep basins", () => {
  it("fails at season 0 and before season 12", () => {
    expect(checkMet(at())).toBe(false);
    expect(checkMet(at({ controls: { season: 11, sigma: 0.25 } }))).toBe(false);
  });

  it("passes at season 12 with sigma = 0.25 once settled", () => {
    expect(checkMet(at({ controls: { season: 12, sigma: 0.25 } }))).toBe(true);
    expect(checkMet(at({ settled: false, controls: { season: 12, sigma: 0.25 } }))).toBe(false);
    expect(HOLLOW_SPREAD_TOL).toBe(0.35);
  });

  it("rejects excessive scatter where ringed elites cannot sit in one hollow", () => {
    expect(checkMet(at({ controls: { season: 12, sigma: 0.85 } }))).toBe(false);
  });
});

describe("step 2 — too little vs too much mutation", () => {
  it("requires both low and high scatter extremes to be witnessed", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { lowSeen: true, highSeen: false } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { lowSeen: false, highSeen: true } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { lowSeen: true, highSeen: true } }))).toBe(true);
  });

  it("confirms the diversity glass really empties at 0.02 and fills at 0.85", () => {
    const low = evolveGa(POP_SIZE, 8, SIGMA_MIN, SCENE_SEED);
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED);
    const high = evolveGa(POP_SIZE, 8, SIGMA_MAX, SCENE_SEED);
    expect(low.diversity).toBeLessThan(0.1);
    expect(mid.diversity).toBeGreaterThan(low.diversity);
    expect(mid.diversity).toBeLessThan(high.diversity);
    expect(high.diversity).toBeGreaterThan(0.9);
  });
});

describe("out of range", () => {
  it("returns false for unknown step indices", () => {
    expect(checkMet(at({ step: -1 }))).toBe(false);
    expect(checkMet(at({ step: 2, seen: { lowSeen: true, highSeen: true } }))).toBe(false);
  });
});
```

## Steps

1. Replace `checks.test.ts` verbatim. Run vitest — red against O15's stub.
2. Replace `checks.ts` with the exact interface above. Run vitest — green.
3. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): add genetic-algorithm step starts and completion checks
