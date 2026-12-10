/**
 * Plate III's teaching checks, pure. The Scene's draw loop gathers the inputs
 * and calls `checkMet`; nothing here touches the DOM.
 *
 * Arriving is not enough: the mark must come to rest. State VI asks for more:
 * the reader must have turned to at least MIN_PARENTS parents, so the bell is
 * seen to come from more than one shape.
 */
import { STATIONS } from "./model";

export const REST_EPS = 0.01;
/** VI: at least this many parents must have been seen. */
export const MIN_PARENTS = 2;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on), 0-based. */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held, playing through, or still settling. */
  dragging: boolean;
  /** VI: how many different parents have been shown at this station. */
  parentsSeen: number;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (!restsOn(i.step, i.value, i.dragging)) return false;
  if (i.step === 5) return i.parentsSeen >= MIN_PARENTS;
  return true;
}
