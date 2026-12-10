/**
 * Plate IX's teaching checks, pure. The Scene's draw loop gathers the inputs and
 * calls `checkMet`; nothing here touches the DOM.
 *
 * Arriving is not enough: the mark must come to rest. At I, III, IV, V and VI
 * that is on the station; at II the probe must also lie along its own spoke.
 */
import { STATIONS } from "./model";

export const REST_EPS = 0.01;
/** II: the needle lies along its spoke when |cos(v, Av)| is above this. */
export const ALIGNED = 0.999;
/** VI: at least this many applications of A in this visit. */
export const MIN_APPLICATIONS = 3;
/** VI: the needle counts as settled within this many degrees of the λ = 3 line. */
export const SETTLED_DEG = 3;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on), 0-based. */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held, playing through, or still settling. */
  dragging: boolean;
  /** II: cos of the angle between the probe's needle and its image. */
  cos: number;
  /** VI: how many times A has been applied in this visit. */
  applications: number;
  /** VI: the unsigned angle in degrees from the needle to the λ = 3 line. */
  offLine: number;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (!restsOn(i.step, i.value, i.dragging)) return false;
  switch (i.step) {
    case 1:
      return Math.abs(i.cos) > ALIGNED;
    case 5:
      return i.applications >= MIN_APPLICATIONS && i.offLine < SETTLED_DEG;
    default:
      return true;
  }
}