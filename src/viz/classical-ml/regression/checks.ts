import type { Vec2 } from "@/viz/kit/math/vec";
import {
  BENCH_ROUNDS,
  COUNTING_FIT,
  OUTLIER_INDEX,
  fitLine,
  predict,
  type Classifier,
  type Line,
} from "./model";

export interface StepStart {
  readonly line: Line;
  readonly outlier: Vec2;
  readonly classifier: Classifier;
  readonly showRings: boolean;
}

export interface Seen {
  startArea: number;
  minArea: number;
  totalFell: boolean;
  totalRose: boolean;
  linearGdSteps: number;
  usedLeastSquares: boolean;
  turnedArrow: boolean;
  logisticGdSteps: number;
  usedBestFit: boolean;
}

export interface CheckInputs {
  step: number;
  controls: {
    line: Line;
    outlier: Vec2;
    classifier: Classifier;
  };
  settled: boolean;
  seen: Seen;
}

const CLEAN_FIT = fitLine(BENCH_ROUNDS);
const HOME_OUTLIER: Vec2 = [BENCH_ROUNDS[OUTLIER_INDEX][0], BENCH_ROUNDS[OUTLIER_INDEX][1]];
const REST_ARROW: Classifier = { w: [0.65, 0.25], b: 0 };

/** Starting state for each of the five lesson steps. */
export const START: readonly StepStart[] = [
  // 1. Misses are squares — edge near the rounds' middle, slightly off-tilt.
  { line: { slope: 0.12, intercept: 1.65 }, outlier: HOME_OUTLIER, classifier: REST_ARROW, showRings: false },
  // 2. The smallest pile — edge noticeably off the least-squares line.
  { line: { slope: -0.08, intercept: 2.85 }, outlier: HOME_OUTLIER, classifier: REST_ARROW, showRings: false },
  // 3. The far round — edge settled on the least-squares fit, outlier at home.
  { line: CLEAN_FIT, outlier: HOME_OUTLIER, classifier: REST_ARROW, showRings: false },
  // 4. Half and back to none — shelf live, arrow at rest.
  { line: CLEAN_FIT, outlier: HOME_OUTLIER, classifier: REST_ARROW, showRings: false },
  // 5. Surprise rings — shelf fit by counting alone, rings visible.
  { line: CLEAN_FIT, outlier: HOME_OUTLIER, classifier: COUNTING_FIT, showRings: true },
];

export function freshSeen(startArea: number): Seen {
  return {
    startArea,
    minArea: startArea,
    totalFell: false,
    totalRose: false,
    linearGdSteps: 0,
    usedLeastSquares: false,
    turnedArrow: false,
    logisticGdSteps: 0,
    usedBestFit: false,
  };
}

/** Tracks whether the pan's total area has fallen from its start and then risen again. */
export function recordArea(seen: Seen, area: number): void {
  if (area < seen.minArea) seen.minArea = area;
  if (seen.startArea - seen.minArea >= 0.25) seen.totalFell = true;
  if (seen.totalFell && area - seen.minArea >= 0.25) seen.totalRose = true;
}

/** Angular difference in degrees in [0, 180]. */
export function angleDiffDeg(a: Vec2, b: Vec2): number {
  const aa = Math.atan2(a[1], a[0]);
  const bb = Math.atan2(b[1], b[0]);
  let d = Math.abs(((aa - bb) * 180) / Math.PI) % 360;
  if (d > 180) d = 360 - d;
  return d;
}

export function checkMet({ step, controls, settled, seen }: CheckInputs): boolean {
  if (!settled) return false;
  switch (step) {
    case 0:
      return seen.totalFell && seen.totalRose;
    case 1:
      return seen.linearGdSteps >= 2 && seen.usedLeastSquares;
    case 2: {
      const gap = Math.abs(controls.outlier[1] - predict(CLEAN_FIT, controls.outlier[0]));
      return gap >= 1.5;
    }
    case 3: {
      const len = Math.hypot(controls.classifier.w[0], controls.classifier.w[1]);
      return seen.turnedArrow && len >= 1.5;
    }
    case 4:
      return seen.logisticGdSteps >= 1 && seen.usedBestFit;
    default:
      return false;
  }
}
