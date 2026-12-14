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
  { w: 1.05, c2: 1.2, flight: 0 },
  { w: 0.72, c2: 1.4, flight: 20 },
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
    case 2: {
      return i.settled && i.seen.flown && i.controls.w >= 0.95 && flight >= 30;
    }
    case 3: {
      return i.settled && flight >= 20;
    }
    default:
      return false;
  }
}
