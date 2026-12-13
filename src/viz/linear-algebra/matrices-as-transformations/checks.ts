import { FLAT_THRESHOLD, det3, matrixForStep, type OrderId } from "./model";

export const TURN_AWAY_DEG = 15;
export const REST_DEG = 4;
export const INSPECT_TURN_DEG = 20;
export const FLIP_INSPECT_DEG = 35;

export interface StepStart {
  readonly turnDeg: number;
  readonly order: OrderId;
}

export const START: readonly StepStart[] = [
  { turnDeg: 0, order: "AB" },
  { turnDeg: 0, order: "AB" },
  { turnDeg: 0, order: "AB" },
  { turnDeg: 0, order: "AB" },
  { turnDeg: 0, order: "AB" },
  { turnDeg: 0, order: "AB" },
];

export interface Seen {
  turnedAway: boolean;
  turnTotalDeg: number;
  abSeen: boolean;
  baSeen: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { turnDeg: number; order: OrderId };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      return i.settled && i.seen.turnedAway && Math.abs(i.controls.turnDeg) <= REST_DEG;
    case 1:
      return i.seen.turnTotalDeg >= INSPECT_TURN_DEG && Math.abs(det3(matrixForStep(1)) - 1) < 1e-9;
    case 2:
      return i.seen.turnTotalDeg >= INSPECT_TURN_DEG && Math.abs(det3(matrixForStep(2)) - 2) < 1e-9;
    case 3:
      return i.seen.turnTotalDeg >= INSPECT_TURN_DEG && Math.abs(det3(matrixForStep(3))) < FLAT_THRESHOLD;
    case 4:
      return i.settled && i.seen.abSeen && i.seen.baSeen;
    case 5:
      return i.seen.turnTotalDeg >= FLIP_INSPECT_DEG && det3(matrixForStep(5)) < 0;
    default:
      return false;
  }
}
