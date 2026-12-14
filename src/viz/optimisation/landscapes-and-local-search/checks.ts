import { BUDGET, SCENE_SEED, firstRingHit } from "./model";

export interface StepStart {
  mode: "hill" | "random";
  restarts: number;
  progress: number;
}

/** Starting state for each of the two steps:
 *  Step 0: one climber on the feeling walk, oil full (progress 0).
 *  Step 1: one climber as step 1 left it (progress 1, trapped). */
export const START: readonly StepStart[] = [
  { mode: "hill", restarts: 1, progress: 0 },
  { mode: "hill", restarts: 1, progress: 1 },
  { mode: "random", restarts: 8, progress: 0 },
  { mode: "hill", restarts: 4, progress: 0 },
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
    case 2: {
      // Blind random search with full oil spent.
      return i.settled && mode === "random" && progress >= SPENT_TOL;
    }
    case 3: {
      // Moderate restart budget comparison on hill climbing.
      return i.settled && mode === "hill" && restarts >= 2 && progress >= SPENT_TOL;
    }
    default:
      return false;
  }
}
