/**
 * Step starting states and discovery checks for "The road over the pass".
 *
 * Each step starts in a clear state where the challenge is NOT yet met, and never plays
 * the moment for the reader.
 */
import { H_MIN, HOLLOW_X, SUMMIT_X, xOfChainage, type ProfileId } from "./model";

export interface StepControls {
  readonly profile: ProfileId;
  readonly x: number;
  readonly h: number;
}

export interface Seen {
  /** Reader dragged either the near or far staff on Step 1. */
  movedStaff: boolean;
  /** Width of math-x span traced in the level book on the current step. */
  tracedSpan: number;
  /** Reader parked the near staff on the summit (x ≈ -2/√3). */
  summit: boolean;
  /** Reader parked the near staff in the hollow (x ≈ +2/√3). */
  hollow: boolean;
  /** Reader sighted the broken-road corner from the left (x < -0.02). */
  leftOfCorner: boolean;
  /** Reader sighted the broken-road corner from the right (x > +0.02). */
  rightOfCorner: boolean;
}

export const REACH_TURNING = 0.14;
export const MOVE_THRESHOLD = 0.12;
export const TINY_H = 0.01;
export const TRACE_SPAN_GOAL = 2.0;

export function freshSeen(): Seen {
  return {
    movedStaff: false,
    tracedSpan: 0,
    summit: false,
    hollow: false,
    leftOfCorner: false,
    rightOfCorner: false,
  };
}

/** Starting control values for steps 0..4 (matching docs/lessons/calculus.md). */
export const START: readonly StepControls[] = [
  // Step 1: staves a wide run apart on the pass's shoulder (chainage 620 and 940)
  { profile: "pass", x: xOfChainage(620), h: 320 / 300 },
  // Step 2: run = 1 on the pass so the sight error is clear and shrinks with h
  { profile: "pass", x: -0.4, h: 1.0 },
  // Step 3: h tiny, book blank, near staff at left end of the pass
  { profile: "pass", x: -1.8, h: H_MIN },
  // Step 4: book pre-traced across summit and hollow; staff starts between them at chainage 900
  { profile: "pass", x: 0.0, h: H_MIN },
  // Step 5: broken-road sheet forward, staff at the corner (chainage 900)
  { profile: "broken", x: 0.0, h: H_MIN },
] as const;

export function checkMet({
  step,
  controls,
  seen,
}: {
  step: number;
  controls: StepControls;
  settled?: boolean;
  seen: Seen;
}): boolean {
  switch (step) {
    case 0:
      return (
        seen.movedStaff ||
        Math.abs(controls.x - START[0].x) >= MOVE_THRESHOLD ||
        Math.abs(controls.h - START[0].h) >= MOVE_THRESHOLD
      );
    case 1:
      return controls.h <= TINY_H;
    case 2:
      return seen.tracedSpan >= TRACE_SPAN_GOAL;
    case 3:
      return controls.profile === "pass" && seen.summit && seen.hollow;
    case 4:
      return controls.profile === "broken" && seen.leftOfCorner && seen.rightOfCorner;
    default:
      return false;
  }
}

export function isNearSummit(x: number): boolean {
  return Math.abs(x - SUMMIT_X) <= REACH_TURNING;
}

export function isNearHollow(x: number): boolean {
  return Math.abs(x - HOLLOW_X) <= REACH_TURNING;
}
