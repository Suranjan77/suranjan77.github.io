/**
 * Plate XX's teaching checks, pure. The Scene's draw loop gathers the inputs and
 * calls `checkMet`; nothing here touches the DOM.
 *
 * As on the other plates, arriving is not enough: the mark must come to rest. At
 * I, IV, V and VI that is on the station; at II and III the figure follows the
 * mark, so it is wherever the mark rests within the step.
 */
import { STATIONS } from "./model";

export const REST_EPS = 0.01;
/** II: the shadow has vanished when |cos| is under this. */
export const EDGE_ON = 0.03;
/** IV: a has grown to this length, and no further turn has moved the needle. */
export const DOUBLED = 3.5;
export const SAME_ANGLE = 1e-6;
/** The shadow under this is bare paper. */
export const NO_SHADOW = 0.05;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on). */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held, playing through, or still settling. */
  dragging: boolean;
  /** cos of the angle between a and b (NaN for a zero vector). */
  cos: number;
  /** a . b. */
  dot: number;
  /** |a|. */
  len: number;
  /** cos of the angle at the first station, for comparison at IV. */
  cosI: number;
  /** V: the ledger's leaders (by dot product) seen since arriving. */
  leadersSeen: readonly string[];
  /** VI: the current query's top word by cosine and by dot product. */
  topCos: string;
  topDot: string;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (i.dragging) return false;
  switch (i.step) {
    case 0: return restsOn(0, i.value, i.dragging);
    case 1: return Math.abs(i.cos) < EDGE_ON;
    case 2: return i.dot < 0;
    case 3: return restsOn(3, i.value, i.dragging) && i.len >= DOUBLED && Math.abs(i.cos - i.cosI) < SAME_ANGLE;
    case 4: return restsOn(4, i.value, i.dragging) && new Set(i.leadersSeen).size >= 2;
    case 5: return restsOn(5, i.value, i.dragging) && i.topCos !== i.topDot;
    default: return false;
  }
}

/** Remember a leader in the list of those seen, without repeats. */
export function noteLeader(seen: readonly string[], leader: string): readonly string[] {
  return seen.includes(leader) ? seen : [...seen, leader];
}
