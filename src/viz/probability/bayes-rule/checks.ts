/**
 * Plate II's teaching checks, pure. The Scene's draw loop gathers the inputs
 * and calls `checkMet`; nothing here touches the DOM.
 *
 * Arriving is not enough: the mark must come to rest. State V asks for more:
 * the prevalence shown must have climbed to at least MIN_PRIOR, so the reader
 * has watched the posterior follow the prior.
 */
import { STATIONS } from "./model";

export const REST_EPS = 0.01;
/** V: the prevalence must be at least this when the mark comes to rest. */
export const MIN_PRIOR = 0.1;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on), 0-based. */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held, playing through, or still settling. */
  dragging: boolean;
  /** The prevalence the grid shows. */
  prior: number;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (!restsOn(i.step, i.value, i.dragging)) return false;
  if (i.step === 4) return i.prior >= MIN_PRIOR;
  return true;
}
