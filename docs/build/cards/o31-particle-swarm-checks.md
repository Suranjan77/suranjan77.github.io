# Card O31: the particle-swarm checks — convergence and premature collapse gates

Owner: qwen. Depends on: O30.

## Goal

Replace O30's `checks` stubs with the real starting states and step gates for `particle-swarm`'s two steps: *Flock convergence* (fly 60 flights at balanced momentum `w = 0.72`, horn `c₂ = 1.4`, settling the lantern in the deepest hollow with every flag gathered near it) and *Premature collapse* (drop `w` to `0.2`, wind the horn to `2.8`, and fly again so the flock snaps onto a local trap and the ledger flattens early).

## Read

- `docs/lessons/optimisation.md` lines 253–271 — the two steps, their starting states, challenges, and checks.
- `docs/build/cards/o30-particle-swarm-model.md` — `PSO_COUNT`, `PSO_C1`, `PSO_FLIGHTS`, `PSO_SEED`, `runPso`.
- `src/viz/optimisation/landscapes-and-local-search/model.ts` line 7 — `GLOBAL_MIN`.

## Files

- Modify: `src/viz/optimisation/particle-swarm/checks.ts` (replace stub)
- Modify: `src/viz/optimisation/particle-swarm/checks.test.ts` (replace stub)

## Interface — `checks.ts`

Pure: imports only `GLOBAL_MIN` from `../landscapes-and-local-search/model` and `PSO_C1`, `PSO_COUNT`, `PSO_FLIGHTS`, `PSO_SEED`, `runPso` from `./model`.

```ts
import { GLOBAL_MIN } from "../landscapes-and-local-search/model";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_SEED, runPso } from "./model";

export interface StepStart {
  readonly w: number;
  readonly c2: number;
  readonly flight: number;
}

/** Starting control values per lesson step (0-indexed). Both steps begin scattered at flight 0
 *  with balanced momentum w = 0.72 and horn c2 = 1.4. */
export const START: readonly StepStart[] = [
  { w: 0.72, c2: 1.4, flight: 0 },
  { w: 0.72, c2: 1.4, flight: 0 },
];

export const CONVERGE_FLIGHTS = PSO_FLIGHTS;
export const FLAG_RADIUS = 0.35;
export const GLOBAL_RADIUS = 0.3;
export const COLLAPSE_W_MAX = 0.35;
export const COLLAPSE_C2_MIN = 2.4;
export const COLLAPSE_FLIGHTS_MIN = 25;
export const COLLAPSE_LOSS_MIN = 0.85;

export interface Seen {
  /** Reader advanced the flight counter by hand or playback. */
  flown: boolean;
  /** Reader adjusted the momentum lever or call horn. */
  tuned: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { w: number; c2: number; flight: number };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  const flight = Math.max(0, Math.min(PSO_FLIGHTS, Math.round(i.controls.flight)));
  switch (i.step) {
    case 0: {
      // Step 1: fly 60 flights so the lantern settles in the deepest basin and every flag ends near it.
      if (!i.settled || !i.seen.flown || flight < CONVERGE_FLIGHTS) return false;
      const state = runPso(PSO_COUNT, flight, i.controls.w, PSO_C1, i.controls.c2, PSO_SEED);
      const nearGlobal = Math.hypot(state.gx - GLOBAL_MIN[0], state.gy - GLOBAL_MIN[1]) <= GLOBAL_RADIUS;
      const flagsGathered = state.particles.every(
        (p) => Math.hypot(p.px - state.gx, p.py - state.gy) <= FLAG_RADIUS,
      );
      return nearGlobal && flagsGathered;
    }
    case 1: {
      // Step 2: drop w near 0.2, wind horn near 2.8, and fly so the flock snaps onto a shallow trap.
      if (!i.settled || !i.seen.flown || !i.seen.tuned) return false;
      if (i.controls.w > COLLAPSE_W_MAX || i.controls.c2 < COLLAPSE_C2_MIN) return false;
      if (flight < COLLAPSE_FLIGHTS_MIN) return false;
      const state = runPso(PSO_COUNT, flight, i.controls.w, PSO_C1, i.controls.c2, PSO_SEED);
      return (
        state.gLoss >= COLLAPSE_LOSS_MIN &&
        Math.hypot(state.gx - GLOBAL_MIN[0], state.gy - GLOBAL_MIN[1]) > 1.0
      );
    }
    default:
      return false;
  }
}
```

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/checks.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { START, checkMet, type CheckInputs, type Seen } from "./checks";

const none: Seen = { flown: false, tuned: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("pins both steps to the scattered opening state", () => {
    expect(START).toHaveLength(2);
    expect(START[0]).toEqual({ w: 0.72, c2: 1.4, flight: 0 });
    expect(START[1]).toEqual({ w: 0.72, c2: 1.4, flight: 0 });
  });
});

describe("step 1 — flock convergence", () => {
  it("does not pass at arrival before flying", () => {
    expect(checkMet(at())).toBe(false);
  });

  it("passes after 60 flights at w = 0.72, c2 = 1.4 once settled", () => {
    expect(
      checkMet(at({ controls: { w: 0.72, c2: 1.4, flight: 60 }, seen: { flown: true, tuned: false } })),
    ).toBe(true);
  });

  it("rejects mid-flight or unsettled states", () => {
    expect(
      checkMet(at({ controls: { w: 0.72, c2: 1.4, flight: 20 }, seen: { flown: true, tuned: false } })),
    ).toBe(false);
    expect(
      checkMet(at({ settled: false, controls: { w: 0.72, c2: 1.4, flight: 60 }, seen: { flown: true, tuned: false } })),
    ).toBe(false);
  });

  it("rejects a prematurely collapsed run on step 1", () => {
    expect(
      checkMet(at({ controls: { w: 0.2, c2: 2.8, flight: 60 }, seen: { flown: true, tuned: true } })),
    ).toBe(false);
  });
});

describe("step 2 — premature collapse", () => {
  it("does not pass at arrival or with balanced settings", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
    expect(
      checkMet(at({ step: 1, controls: { w: 0.72, c2: 1.4, flight: 60 }, seen: { flown: true, tuned: true } })),
    ).toBe(false);
  });

  it("passes when w = 0.2 and c2 = 2.8 collapse onto a local trap", () => {
    expect(
      checkMet(at({ step: 1, controls: { w: 0.2, c2: 2.8, flight: 60 }, seen: { flown: true, tuned: true } })),
    ).toBe(true);
    expect(
      checkMet(at({ step: 1, controls: { w: 0.2, c2: 2.8, flight: 30 }, seen: { flown: true, tuned: true } })),
    ).toBe(true);
  });

  it("requires both tuning and flying, and rejects out-of-range steps", () => {
    expect(
      checkMet(at({ step: 1, controls: { w: 0.2, c2: 2.8, flight: 60 }, seen: { flown: true, tuned: false } })),
    ).toBe(false);
    expect(checkMet(at({ step: 2, seen: { flown: true, tuned: true } }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
```

## Steps

1. Replace `src/viz/optimisation/particle-swarm/checks.test.ts` with the file above.
2. Replace `src/viz/optimisation/particle-swarm/checks.ts` with the file in Interface.
3. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): add particle-swarm step starts and convergence/collapse checks
