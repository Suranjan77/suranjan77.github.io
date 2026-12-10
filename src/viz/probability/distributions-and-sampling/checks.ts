/**
 * Plate I's teaching checks, pure. The Scene's draw loop gathers the inputs
 * and calls `checkMet`; nothing here touches the DOM.
 *
 * Arriving is not enough: the mark must come to rest. State II asks for more
 * than rest — at least MIN_FALLEN grains must have fallen before the mark is
 * released, so the falling is seen, not skipped.
 */
import { STATIONS } from "./model";

export const REST_EPS = 0.01;
/** II: at least this many grains must have fallen before the mark is released. */
export const MIN_FALLEN = 1000;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on), 0-based. */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held, playing through, or still settling. */
  dragging: boolean;
  /** II: how many grains have fallen so far. */
  fallen: number;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (!restsOn(i.step, i.value, i.dragging)) return false;
  if (i.step === 1) return i.fallen >= MIN_FALLEN;
  return true;
}