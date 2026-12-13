import { crossEntropy, surprisal } from "./model";

/** A share change that counts as "moved": five percentage points of grain. */
export const MOVED = 0.05;

/** Bits of slack around log₂ 5 for the level witness. */
export const LEVEL_SLACK = 0.01;

/** Bits of slack at the certain end — brim-full reads 0.0456; a 90% drag fails. */
export const BRIM_SLACK = 0.05;

/** The step-4 certainty clause: brim is 0.996, so 0.99 admits float dust only. */
export const CERTAIN = 0.99;

/** The step-4 identity slack; the collapse never exceeds 0.0798 bits. */
export const COLLAPSE_TOL = 0.1;

export interface Seen {
  /** A belief sack dragged ≥ MOVED by the reader's hand — never by the wheel's pour. */
  qMoved: boolean;
  /** The transfer wheel turned to its stop (1) at least once. */
  poured: boolean;
  /** A truth sack dragged ≥ MOVED by the reader's hand. */
  pNudged: boolean;
  /** The unavoidable slat read log₂ 5 within LEVEL_SLACK bits. */
  pLevel: boolean;
  /** The unavoidable slat read ≈ zero, within BRIM_SLACK bits. */
  pCertain: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { p: readonly number[]; q: readonly number[] };
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      return i.seen.qMoved;
    case 1:
      return i.seen.pLevel && i.seen.pCertain;
    case 2:
      return i.seen.poured && i.seen.pNudged;
    case 3: {
      const p = i.controls.p;
      const top = Math.max(...p);
      if (top < CERTAIN) return false;
      const k = p.indexOf(top);
      return Math.abs(crossEntropy(p, i.controls.q) - surprisal(i.controls.q)[k]) <= COLLAPSE_TOL;
    }
    default:
      return false;
  }
}
