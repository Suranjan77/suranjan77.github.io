/**
 * Plate X's teaching checks, pure. The Scene's draw loop gathers the inputs and
 * calls `checkMet`; nothing here touches the DOM.
 *
 * Arriving is not enough: the mark must come to rest. At every station that is
 * on the station; V also asks for two changes of k, and VI for a k that keeps
 * enough of the facade's ink.
 */
import { STATIONS } from "./model";

export const REST_EPS = 0.01;
/** V: at least this many changes of k in this visit. */
export const MIN_K_CHANGES = 2;
/** VI: the share of the facade's ink that counts as enough. */
export const ENOUGH = 0.95;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on), 0-based. */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held, playing through, or still settling. */
  dragging: boolean;
  /** V: how many times k has been changed in this visit. */
  kChanges: number;
  /** VI: the share of the facade's ink the current k keeps. */
  energy: number;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (!restsOn(i.step, i.value, i.dragging)) return false;
  switch (i.step) {
    case 4:
      return i.kChanges >= MIN_K_CHANGES;
    case 5:
      return i.energy >= ENOUGH;
    default:
      return true;
  }
}