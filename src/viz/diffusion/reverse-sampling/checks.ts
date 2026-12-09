/**
 * Plate XXXII's teaching checks, pure. The Scene's draw loop gathers the inputs
 * and calls `checkMet`; nothing here touches the DOM.
 *
 * As on the matrices plate, arriving is not enough: the mark must come to rest
 * (released) on the step's station, except at II, where it rests anywhere
 * between the static and home. Each step adds its own action.
 */
import { HOME, STATIONS, type Sampler } from "./model";

export const REST_EPS = 0.01;
/** At II the mark must rest this far from both I and III: in the blur, not at either end. */
export const MID_MARGIN = 0.15;
/** At V the window counts as back when fewer than this share of grains land on the glass. */
export const BACK_OFF = 0.35;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on). */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held (or playing through). */
  dragging: boolean;
  /** Step 0: the farthest the mark has been dragged from station I since arriving. */
  farthest: number;
  /** The step count and sampler of the station's run. */
  count: number;
  sampler: Sampler;
  /** Step counts and samplers the reader has seen at this station since arriving. */
  countsSeen: readonly number[];
  samplersSeen: readonly Sampler[];
  /** Share of the shown run's grains that landed off the tracery, or null while it is being cut. */
  off: number | null;
}

export const restsOn = (station: number, value: number, dragging: boolean) =>
  !dragging && Math.abs(value - station / (STATIONS - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= STATIONS) return false;
  if (i.step === 1) {
    const u = i.value / HOME;
    return !i.dragging && u > MID_MARGIN && u < 1 - MID_MARGIN;
  }
  if (!restsOn(i.step, i.value, i.dragging)) return false;
  switch (i.step) {
    case 0: return i.farthest >= 0.05;
    case 2: return true;
    case 3: return i.count === 1 && i.off !== null;
    case 4: return i.countsSeen.length >= 2 && i.off !== null && i.off < BACK_OFF;
    case 5: return i.samplersSeen.includes("ddim") && i.samplersSeen.includes("ddpm") && i.off !== null;
    default: return false;
  }
}
