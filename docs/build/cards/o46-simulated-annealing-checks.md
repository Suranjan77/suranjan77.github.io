# Card O46: the simulated-annealing checks — cold trap and hot barrier-vault gates

Owner: qwen. Depends on: O45.

## Goal

Replace O45's `checks` stubs with the real starting states and step gates for `simulated-annealing`'s two steps: *Frozen in the shallow trap* (`T₀ = 0.1`, drip stopped, 20 hammer strikes with zero ridge crossings) and *Vaulting the barrier* (raise `T₀` to `1.6`, run the cooling drip to the end of the 120-step schedule, showing ridge vaults while hot and settling in the deep right hollow with none after cooling).

## Read

- `docs/lessons/optimisation.md` lines 342–359 — the two steps, starting states, challenges, and checks.
- `docs/build/cards/o45-simulated-annealing-model.md` — `SA_COOLING`, `SA_SEED`, `SA_STEPS`, `runAnnealingDetailed`.

## Files

- Modify: `src/viz/optimisation/simulated-annealing/checks.ts` (replace stub)
- Modify: `src/viz/optimisation/simulated-annealing/checks.test.ts` (replace stub)

## Interface — `checks.ts`

Pure: imports only `SA_COOLING`, `SA_SEED`, `SA_STEPS`, `runAnnealingDetailed` from `./model`.

```ts
import { SA_COOLING, SA_SEED, SA_STEPS, runAnnealingDetailed } from "./model";

export interface StepStart {
  readonly tStart: number;
  readonly strikes: number;
  readonly dripRunning: boolean;
}

/** Starting control values per lesson step (0-indexed). Both begin cold in the shallow left hollow. */
export const START: readonly StepStart[] = [
  { tStart: 0.1, strikes: 0, dripRunning: false },
  { tStart: 0.1, strikes: 0, dripRunning: false },
];

export const COLD_T_MAX = 0.15;
export const COLD_STRIKES_MIN = 20;
export const HOT_T_MIN = 1.4;
export const DEEP_SETTLE_X = 0.8;

export interface Seen {
  /** Reader struck the hammer by hand at least once. */
  hammered: boolean;
  /** Reader raised the furnace dial. */
  heated: boolean;
  /** Reader started the cooling drip schedule. */
  dripped: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { tStart: number; strikes: number; dripRunning: boolean };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  const strikes = Math.max(0, Math.min(SA_STEPS, Math.round(i.controls.strikes)));
  switch (i.step) {
    case 0: {
      // Step 1: at T0 ≈ 0.1, 20 hammer strikes with no ridge crossing.
      if (!i.settled || !i.seen.hammered) return false;
      if (i.controls.tStart > COLD_T_MAX || strikes < COLD_STRIKES_MIN) return false;
      const trace = runAnnealingDetailed(strikes, i.controls.tStart, SA_COOLING, SA_SEED);
      return trace.ridgeCrossings === 0 && trace.xs[strikes] < 0;
    }
    case 1: {
      // Step 2: raised dial near 1.6, ran cooling drip to the end, vaulted ridge while hot,
      // and settled in the deep right hollow with no late cold crossings.
      if (!i.settled || !i.seen.heated || !i.seen.dripped) return false;
      if (i.controls.tStart < HOT_T_MIN || strikes < SA_STEPS) return false;
      const trace = runAnnealingDetailed(SA_STEPS, i.controls.tStart, SA_COOLING, SA_SEED);
      const hotCrossings = trace.proposals.filter((p) => p.crossedRidge && p.temp > 0.5).length;
      const coldCrossings = trace.proposals.filter((p) => p.crossedRidge && p.temp <= 0.3).length;
      return hotCrossings >= 2 && coldCrossings === 0 && trace.xs[SA_STEPS] >= DEEP_SETTLE_X;
    }
    default:
      return false;
  }
}
```

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/checks.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { START, checkMet, type CheckInputs, type Seen } from "./checks";

const none: Seen = { hammered: false, heated: false, dripped: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("begins both steps cold at T0 = 0.1 with drip stopped", () => {
    expect(START).toHaveLength(2);
    expect(START[0]).toEqual({ tStart: 0.1, strikes: 0, dripRunning: false });
    expect(START[1]).toEqual({ tStart: 0.1, strikes: 0, dripRunning: false });
  });
});

describe("step 1 — frozen in the shallow trap", () => {
  it("does not pass before 20 hammer strikes", () => {
    expect(checkMet(at())).toBe(false);
    expect(
      checkMet(at({ controls: { tStart: 0.1, strikes: 10, dripRunning: false }, seen: { ...none, hammered: true } })),
    ).toBe(false);
  });

  it("passes after 20 cold strikes with zero ridge crossings", () => {
    expect(
      checkMet(at({ controls: { tStart: 0.1, strikes: 20, dripRunning: false }, seen: { ...none, hammered: true } })),
    ).toBe(true);
  });

  it("rejects hot settings on step 1", () => {
    expect(
      checkMet(at({ controls: { tStart: 1.6, strikes: 20, dripRunning: false }, seen: { ...none, hammered: true } })),
    ).toBe(false);
  });
});

describe("step 2 — vaulting the barrier", () => {
  it("does not pass cold or mid-schedule", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
    expect(
      checkMet(at({
        step: 1,
        controls: { tStart: 1.6, strikes: 40, dripRunning: false },
        seen: { hammered: false, heated: true, dripped: true },
      })),
    ).toBe(false);
  });

  it("passes when T0 = 1.6 runs to step 120 and settles in the deep right hollow", () => {
    expect(
      checkMet(at({
        step: 1,
        controls: { tStart: 1.6, strikes: 120, dripRunning: false },
        seen: { hammered: false, heated: true, dripped: true },
      })),
    ).toBe(true);
  });

  it("rejects out-of-range steps", () => {
    expect(checkMet(at({ step: 2, seen: { hammered: true, heated: true, dripped: true } }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
```

## Steps

1. Replace `src/viz/optimisation/simulated-annealing/checks.test.ts` verbatim.
2. Replace `src/viz/optimisation/simulated-annealing/checks.ts` per Interface.
3. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): add simulated-annealing step starts and trap/vault checks
