/**
 * The five step gates for forward-noising. Pure: the scene feeds the crank,
 * schedule lever, tag ring, settled flag and seen progress; each step answers
 * whether the reader has completed its challenge.
 */
import type { Schedule } from "@/viz/kit/math/diffusion";
import { halfwayTime } from "./model";

export interface StepStart {
  t: number;
  schedule: Schedule;
  tags: boolean;
}

export const START: readonly StepStart[] = [
  { t: 0.08, schedule: "linear", tags: false }, // 1. A pinch of noise
  { t: 0.08, schedule: "linear", tags: false }, // 2. Jump straight to any t
  { t: 0.35, schedule: "linear", tags: false }, // 3. Nothing left
  { t: 0.5, schedule: "linear", tags: false },  // 4. Schedules differ
  { t: 0.12, schedule: "cosine", tags: true },  // 5. Follow single points
];

export interface CheckInputs {
  step: number;
  controls: { t: number; schedule: Schedule; tags: boolean };
  settled: boolean;
  seen: {
    movedCrank: boolean;
    reachedMid: boolean;
    crossedHalf: boolean;
  };
}

export function freshSeen(): CheckInputs["seen"] {
  return { movedCrank: false, reachedMid: false, crossedHalf: false };
}

/** Records progress on a step as the reader moves the controls. */
export function recordProgress(
  seen: CheckInputs["seen"],
  controls: CheckInputs["controls"],
  startT: number,
  prevT: number,
): void {
  if (Math.abs(controls.t - startT) >= 0.015) seen.movedCrank = true;
  if (controls.t >= 0.45) seen.reachedMid = true;
  if (controls.tags) {
    const half = halfwayTime(controls.schedule);
    if ((prevT <= half && controls.t >= half) || (prevT >= half && controls.t <= half)) {
      if (Math.abs(controls.t - prevT) > 1e-4) seen.crossedHalf = true;
    }
  }
}

export function checkMet(i: CheckInputs): boolean {
  if (!i.settled) return false;
  switch (i.step) {
    case 0:
      // A pinch of noise: nudged the crank while staying in the crisp low-noise range.
      return i.seen.movedCrank && i.controls.t > 0 && i.controls.t <= 0.25;
    case 1:
      // Jump straight to any t: turned to mid-century (>= 0.45) and returned to 0.
      return i.seen.reachedMid && i.controls.t <= 0.02;
    case 2:
      // Nothing left: pushed the crank to 1.
      return i.controls.t >= 0.98;
    case 3:
      // Schedules differ: flipped the ledger lever to cosine.
      return i.controls.schedule === "cosine";
    case 4:
      // Follow single points: swept a tagged grain across halfwayTime(schedule).
      return i.controls.tags && i.seen.crossedHalf;
    default:
      return false;
  }
}
