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
