/**
 * Plate XXI's teaching checks, pure. The Scene's draw loop gathers the inputs and
 * calls `checkMet`; nothing here touches the DOM.
 *
 * I-V: the mark must come to rest on the station. VI: at rest on VI, with the
 * line turned at least three times.
 */
import { STATIONS } from "./model";

export const REST_EPS = 0.01;
export const MIN_TURNS = 3;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on), 0-based. */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held, playing through, or still settling. */
  dragging: boolean;
  /** VI: how many times the line has been turned in this visit. */
  turns: number;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (!restsOn(i.step, i.value, i.dragging)) return false;
  return i.step < 5 ? true : i.turns >= MIN_TURNS;
}
