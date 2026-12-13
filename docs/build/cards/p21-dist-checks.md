# Card P21: the distributions-and-sampling checks — six step starts and the 1,000-grain gate

Owner: qwen. Depends on: P20.

## Goal

Replace P20's `checks.ts` and `checks.test.ts` stubs with the real step-start table and
teaching checks for the six steps of *The hopper and the ramp board*. Explicitly remove
the legacy `restsOn` helper and its tests (this lesson is one of the nine old plate
lessons that exported `restsOn`). Carry over `MIN_FALLEN = 1000` for step 2's pour gate,
where the reader holds the hopper gate until at least 1,000 grains have fallen.

## Read

- `docs/lessons/probability.md` lines 160–191 — Control and Steps 1–6 (step 2 check:
  hold long enough for ≥ 1,000 grains; step 3: n = 2,000 with density curve; step 4:
  exponential board; step 5: mixture board; step 6: Fig. 3 inset).
- `docs/build/cards/p20-dist-model.md` — `PILE_N`, `type DistributionId`.
- `docs/build/cards/p81-mle-checks.md` lines 40–155 — `START` + `checkMet` pattern.

## Files

- Modify: `src/viz/probability/distributions-and-sampling/checks.ts` (replace stub; no
  `restsOn`, no `REST_EPS`)
- Modify: `src/viz/probability/distributions-and-sampling/checks.test.ts` (replace stub;
  no `restsOn` tests)

## Interface — `checks.ts`

Pure: imports only `PILE_N` and `type DistributionId` from `./model`. No DOM, no React,
no `restsOn`.

```ts
import { PILE_N, type DistributionId } from "./model";

/** The lesson's six steps. */
export const STEP_COUNT = 6;

/** Step 2 (index 1): the reader must hold the gate until at least this many grains fall. */
export const MIN_FALLEN = 1000;

export interface StepStart {
  /** Initial hold value in [0, 1] (n = Math.round(hold * PILE_N)). */
  readonly hold: number;
  /** Which carved ramp board sits in the chute. */
  readonly board: DistributionId;
  /** Whether the true density curve p(x) and its shaded area are drawn over the pile. */
  readonly showDensity: boolean;
  /** Whether the Fig. 3 inset panel appears at upper right. */
  readonly showInset: boolean;
}

/** Starting state for each of the six steps (0-based). */
export const START: readonly StepStart[] = [
  { hold: 0, board: "normal", showDensity: false, showInset: false },      // 0: The rule
  { hold: 0, board: "normal", showDensity: false, showInset: false },      // 1: Falling
  { hold: 1, board: "normal", showDensity: true, showInset: false },       // 2: The pile
  { hold: 1, board: "exponential", showDensity: true, showInset: false },  // 3: Exponential
  { hold: 1, board: "bimodal", showDensity: true, showInset: false },      // 4: Two humps
  { hold: 1, board: "bimodal", showDensity: true, showInset: true },       // 5: Steep is dense
];

export interface Seen {
  /** True once the reader has held the gate on the current step. */
  poured: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { n: number };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      // The rule: grains sit evenly on the u-rule and the floor is empty.
      return i.settled && i.controls.n === 0;
    case 1:
      // Falling: the reader holds the gate long enough for at least MIN_FALLEN grains.
      return i.controls.n >= MIN_FALLEN;
    case 2:
    case 3:
    case 4:
    case 5:
      // The pile, Exponential, Two humps, Steep is dense: full 2,000-grain pile at rest.
      return i.settled && i.controls.n >= PILE_N;
    default:
      return false;
  }
}
```

## Tests (copy exactly)

Replace `src/viz/probability/distributions-and-sampling/checks.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { PILE_N } from "./model";
import { MIN_FALLEN, START, STEP_COUNT, checkMet, type CheckInputs } from "./checks";

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { n: 0 },
  settled: true,
  seen: { poured: false },
  ...over,
});

describe("START", () => {
  it("defines six step starts matching the design's boards and overlays", () => {
    expect(STEP_COUNT).toBe(6);
    expect(START).toHaveLength(6);
    expect(START[0]).toEqual({ hold: 0, board: "normal", showDensity: false, showInset: false });
    expect(START[1]).toEqual({ hold: 0, board: "normal", showDensity: false, showInset: false });
    expect(START[2]).toEqual({ hold: 1, board: "normal", showDensity: true, showInset: false });
    expect(START[3]).toEqual({ hold: 1, board: "exponential", showDensity: true, showInset: false });
    expect(START[4]).toEqual({ hold: 1, board: "bimodal", showDensity: true, showInset: false });
    expect(START[5]).toEqual({ hold: 1, board: "bimodal", showDensity: true, showInset: true });
  });
});

describe("checkMet", () => {
  it("step 1 (The rule): passes when settled with an empty floor", () => {
    expect(checkMet(at({ step: 0, controls: { n: 0 }, settled: true }))).toBe(true);
    expect(checkMet(at({ step: 0, controls: { n: 1 }, settled: true }))).toBe(false);
    expect(checkMet(at({ step: 0, controls: { n: 0 }, settled: false }))).toBe(false);
  });

  it("step 2 (Falling): requires at least MIN_FALLEN = 1,000 grains fallen", () => {
    expect(MIN_FALLEN).toBe(1000);
    expect(checkMet(at({ step: 1, controls: { n: 0 } }))).toBe(false);
    expect(checkMet(at({ step: 1, controls: { n: 999 } }))).toBe(false);
    expect(checkMet(at({ step: 1, controls: { n: 1000 }, settled: false }))).toBe(true);
    expect(checkMet(at({ step: 1, controls: { n: 1000 }, settled: true }))).toBe(true);
    expect(checkMet(at({ step: 1, controls: { n: PILE_N }, settled: true }))).toBe(true);
  });

  it("steps 3–6: pass when settled at a full pile of 2,000 grains", () => {
    for (const step of [2, 3, 4, 5]) {
      expect(checkMet(at({ step, controls: { n: PILE_N }, settled: true }))).toBe(true);
      expect(checkMet(at({ step, controls: { n: PILE_N - 1 }, settled: true }))).toBe(false);
      expect(checkMet(at({ step, controls: { n: PILE_N }, settled: false }))).toBe(false);
    }
  });

  it("returns false for out-of-range steps", () => {
    expect(checkMet(at({ step: -1, controls: { n: PILE_N } }))).toBe(false);
    expect(checkMet(at({ step: 6, controls: { n: PILE_N } }))).toBe(false);
  });
});
```

## Steps

1. Replace `checks.test.ts` with the test file above. Run
   `npx vitest run src/viz/probability/distributions-and-sampling/checks.test.ts` — red.
2. Replace `checks.ts` with the implementation in Interface. Confirm `restsOn` is absent.
3. Run the CHECK below and confirm all tests, typecheck and lint pass.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): replace distributions-and-sampling checks and drop restsOn
