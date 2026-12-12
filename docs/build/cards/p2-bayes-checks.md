# Card P2: bayes-rule checks — the six step gates

Owner: qwen. Depends on: P1.

## Goal

Replace P1's stub `checks.ts` and `checks.test.ts` with the real gates: `START`, the
fixed arrival state of each of the six steps, and `checkMet`, one rule per step that
reads a counted fact — the wheel at the bottom, nine ill in the cart, the healthy more
than five to one, the cart of 59, the wheel at 1 in 5, 8 of 11 on the second test. The
old `restsOn`, `REST_EPS` and `MIN_PRIOR` stay dead: nothing outside the folder ever
imported them and the new file must not reintroduce them.

## Read

- `docs/lessons/probability.md` lines 61–104 (the control rules — the wheel keeps its
  value across steps — and the six steps, each ending in its check line; the gates
  mirror those lines one for one).
- `src/viz/probability/bayes-rule/checks.ts` lines 1–14 (P1's stub: the `CheckInputs`
  shape this card completes; the stub body of `checkMet` is what the switch replaces).
- `src/content/curriculum/lessons/probability.ts` lines 118–161 (the six challenges the
  gates report on, in the lesson's own words).

## Files

- Modify: `src/viz/probability/bayes-rule/checks.ts`
- Modify: `src/viz/probability/bayes-rule/checks.test.ts`

## Interface

`checks.ts` stays pure: no imports, no canvas, no engine. The scene (P4 onward) feeds
`checkMet` the wheel, the settled flag and the counts it sees, and reports the boolean
to `host.report`.

The whole new file, in full:

```ts
/* The six gates. Pure: the scene feeds them the wheel, the settled flag and the
   counts it sees; each step answers with one counted fact. No restsOn, no REST_EPS,
   no MIN_PRIOR — the old geometry checks are gone for good. */

/** Where the wheel stands and which town is laid when a step begins. */
export interface StepStart {
  /** The dial's value on arrival: 0.01 = 1 in 100. The scene writes the dial from
   *  here only on the initial mount and on arrival at the last step (index 5);
   *  elsewhere the wheel keeps whatever value the reader left it. */
  wheel: number;
  /** Which town the scene lays on arrival. "fresh" re-lays town(prevalence) at the
   *  wheel's current value; "ill-done", "sifted" and "cart" rebuild the model's own
   *  deterministic 1% states — 9 ill in the cart with one lot left on the plan, the
   *  full sift of 59, the cart's 59 re-laid for the second test — whatever wheel
   *  shows, so a deep link to any step lands on the design's numbers. */
  town: "fresh" | "ill-done" | "sifted" | "cart";
}

export const START: readonly StepStart[] = [
  { wheel: 0.01, town: "fresh" },    // 1. The population — wheel at the bottom
  { wheel: 0.01, town: "fresh" },    // 2. The test finds the ill — shake the ill through
  { wheel: 0.01, town: "ill-done" }, // 3. False alarms — nine ill in the cart, keep shaking
  { wheel: 0.01, town: "sifted" },   // 4. The posterior — the full cart of 59
  { wheel: 0.01, town: "fresh" },    // 5. A commoner illness — re-lay at the new rate
  { wheel: 0.01, town: "cart" },     // 6. Test again — the cart's 59 on the small plan
];

export interface CheckInputs {
  step: number;
  controls: { wheel: number };
  settled: boolean;
  seen: { cartIll: number; cartWell: number; secondIll: number; secondWell: number };
}

/** Half the dial's 0.005 step: "the wheel reads 1 in 100". */
const WHEEL_EPS = 0.0025;

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      return Math.abs(i.controls.wheel - 0.01) <= WHEEL_EPS;
    case 1:
      return i.settled && i.seen.cartIll === 9 && i.seen.cartWell === 0;
    case 2:
      return i.settled && i.seen.cartWell > 5 * i.seen.cartIll;
    case 3:
      return i.settled && i.seen.cartIll === 9 && i.seen.cartIll + i.seen.cartWell === 59;
    case 4:
      return i.settled && i.controls.wheel >= 0.2;
    case 5:
      return i.settled && i.seen.secondIll === 8 && i.seen.secondIll + i.seen.secondWell === 11;
    default:
      return false;
  }
}
```

The six rules, against the design's check lines (probability.md 77–104):

1. The ten shuttered lots are findable; the wheel reads 1 in 100 → the dial is within
   half a step of 0.01. Settled is not required: the position is a fact, not a motion.
2. The cart holds 9 figures, all cross-hatched → `cartIll === 9 && cartWell === 0`.
   The step-2 shake sifts the ill only (P7), so no well figure can join yet.
3. The healthy outnumber the ill more than five to one → `cartWell > 5 * cartIll`,
   strictly: 45 against 9 is not yet five-to-one-over, 50 against 9 is.
4. The reader can state 9 of 59 from the board alone → the full cart: 9 ill and 59
   in all (`cartIll + cartWell === 59`), settled.
5. The reader stops with the wheel at 1 in 5 or more → `wheel >= 0.2`; the cart's
   refill is P7/P8's business, the gate only pins the wheel.
6. 8 of 11 is legible on the board → `secondIll === 8` and `secondIll + secondWell === 11`.

Consumer contract (P4, P6, P7, P10 implement it; P2 only defines the data): on every
step arrival the scene rebuilds the town from `START[step].town`, resets the shake
(`hold.set(0)`), and writes the dial from `START[step].wheel` **only** on the initial
mount or on arrival at index 5 — elsewhere the wheel keeps the reader's value, because
step 5's story needs it (probability.md 72–73).

## Tests (copy exactly)

Replace `checks.test.ts` wholesale with:

```ts
import { describe, expect, it } from "vitest";
import { checkMet, START, type CheckInputs } from "./checks";

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { wheel: 0.01 },
  settled: true,
  seen: { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 },
  ...over,
});

describe("START", () => {
  it("pins the six arrival states", () => {
    expect(START).toHaveLength(6);
    expect(START.map((s) => s.town)).toEqual(["fresh", "fresh", "ill-done", "sifted", "fresh", "cart"]);
    for (const s of START) expect(s.wheel).toBe(0.01);
  });
});

describe("checkMet", () => {
  it("step 1 wants the wheel at the bottom of its travel", () => {
    expect(checkMet(at({ controls: { wheel: 0.01 } }))).toBe(true);
    expect(checkMet(at({ controls: { wheel: 0.0125 } }))).toBe(true);
    expect(checkMet(at({ controls: { wheel: 0.0075 } }))).toBe(true);
    expect(checkMet(at({ controls: { wheel: 0.015 } }))).toBe(false);
    expect(checkMet(at({ controls: { wheel: 0.005 } }))).toBe(false);
  });

  it("step 1 does not care whether anything is moving", () => {
    expect(checkMet(at({ settled: false }))).toBe(true);
  });

  it("step 2 wants the nine ill in the cart and nobody else", () => {
    const nine = { cartIll: 9, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(checkMet(at({ step: 1, seen: nine }))).toBe(true);
    expect(checkMet(at({ step: 1, settled: false, seen: nine }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...nine, cartWell: 1 } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...nine, cartIll: 8 } }))).toBe(false);
  });

  it("step 3 wants the healthy to outnumber the ill more than five to one", () => {
    const sifted = { cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 };
    expect(checkMet(at({ step: 2, seen: sifted }))).toBe(true);
    expect(checkMet(at({ step: 2, seen: { ...sifted, cartWell: 45 } }))).toBe(false);
    expect(checkMet(at({ step: 2, settled: false, seen: sifted }))).toBe(false);
  });

  it("step 4 wants the full cart of 59 with all nine ill", () => {
    const full = { cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 };
    expect(checkMet(at({ step: 3, seen: full }))).toBe(true);
    expect(checkMet(at({ step: 3, seen: { ...full, cartWell: 49 } }))).toBe(false);
    expect(checkMet(at({ step: 3, seen: { ...full, cartIll: 8, cartWell: 51 } }))).toBe(false);
  });

  it("step 5 wants the wheel at 1 in 5 or higher", () => {
    expect(checkMet(at({ step: 4, controls: { wheel: 0.2 } }))).toBe(true);
    expect(checkMet(at({ step: 4, controls: { wheel: 0.4 } }))).toBe(true);
    expect(checkMet(at({ step: 4, controls: { wheel: 0.195 } }))).toBe(false);
    expect(checkMet(at({ step: 4, settled: false, controls: { wheel: 0.4 } }))).toBe(false);
  });

  it("step 6 wants 8 of the 11 second-round positives to be ill", () => {
    const eight = { cartIll: 0, cartWell: 0, secondIll: 8, secondWell: 3 };
    expect(checkMet(at({ step: 5, seen: eight }))).toBe(true);
    expect(checkMet(at({ step: 5, seen: { ...eight, secondWell: 4 } }))).toBe(false);
    expect(checkMet(at({ step: 5, seen: { ...eight, secondIll: 7, secondWell: 4 } }))).toBe(false);
    expect(checkMet(at({ step: 5, settled: false, seen: eight }))).toBe(false);
  });

  it("says no to a step it does not know", () => {
    expect(checkMet(at({ step: 6 }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
```

## Steps

1. Replace `checks.test.ts` with the file above. Run
   `npx vitest run src/viz/probability/bayes-rule/checks.test.ts` — red: the stub has
   no `START` and its `checkMet` ignores the step.
2. Replace `checks.ts` with the file in Interface, verbatim. Same command — green.
3. Run the check below, then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule

COMMIT: feat(bayes): check each step on its own counted fact