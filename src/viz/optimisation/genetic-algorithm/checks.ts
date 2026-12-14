import { POP_SIZE, RINGED_COUNT, SCENE_SEED, evolveGa, ringedSpread } from "./model";

export interface StepStart {
  season: number;
  sigma: number;
}

/** Starting state for each step:
 *  Step 0: 32 stars scattered, season 0, σ = 0.25.
 *  Step 1: flock as step 1 left it, season 12, σ = 0.25. */
export const START: readonly StepStart[] = [
  { season: 0, sigma: 0.25 },
  { season: 12, sigma: 0.25 },
  { season: 1, sigma: 0.25 },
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
    case 2: {
      return i.settled && season >= 6;
    }
    case 3: {
      return i.settled && season >= 12 && sigma >= 0.15 && sigma <= 0.4;
    }
    default:
      return false;
  }
}
