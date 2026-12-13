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
      return Math.abs(i.controls.wheel - 0.01) <= WHEEL_EPS + 1e-12;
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
