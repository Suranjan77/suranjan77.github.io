import { SCOOP_COUNTS, type GrainId, type ScoopCount } from "./model";

/** Minimum distinct grains the reader must try on step 6 ("Any parent"). */
export const MIN_GRAINS = 2;

/** Arrival state of each of the six steps. */
export interface StepStart {
  /** Detent index into SCOOP_COUNTS (0 → 1, 1 → 2, 2 → 5, 3 → 30). */
  crankIndex: number;
  /** Grain loaded in the bin on arrival. */
  grain: GrainId;
  /** False on step 1 (empty plaster wall); true on steps 2–6. */
  wallOpen: boolean;
  /** True only on step 6, when the reader may swap grains on the shelf. */
  shelfLive: boolean;
}

export const START: readonly StepStart[] = [
  { crankIndex: 0, grain: "skewed", wallOpen: false, shelfLive: false }, // 1. The parent
  { crankIndex: 0, grain: "skewed", wallOpen: true, shelfLive: false }, // 2. n = 1
  { crankIndex: 1, grain: "skewed", wallOpen: true, shelfLive: false }, // 3. n = 2
  { crankIndex: 2, grain: "skewed", wallOpen: true, shelfLive: false }, // 4. n = 5
  { crankIndex: 3, grain: "skewed", wallOpen: true, shelfLive: false }, // 5. n = 30
  { crankIndex: 3, grain: "skewed", wallOpen: true, shelfLive: true }, // 6. Any parent
];

/** Snap a continuous dial value in [0, 3] to the nearest scoop detent. */
export function snapCrankIndex(v: number): number {
  return Math.max(0, Math.min(SCOOP_COUNTS.length - 1, Math.round(v)));
}

export function scoopsAt(crankIndex: number): ScoopCount {
  return SCOOP_COUNTS[snapCrankIndex(crankIndex)];
}

export interface Seen {
  /** Number of distinct grains viewed at n = 30 on step 6 (starts at 1 for the arrival grain). */
  grainsCount: number;
}

export interface CheckInputs {
  step: number;
  controls: { scoops: ScoopCount; grain: GrainId };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      // Step 1 ("The parent"): exponential grain shown above an empty wall.
      return i.controls.grain === "skewed";
    case 1:
      // Step 2 ("n = 1"): crank settled at 1 scoop per sack.
      return i.settled && i.controls.scoops === 1;
    case 2:
      // Step 3 ("n = 2"): crank settled at 2 scoops per sack.
      return i.settled && i.controls.scoops === 2;
    case 3:
      // Step 4 ("n = 5"): crank settled at 5 scoops per sack (red chalk bell over tally).
      return i.settled && i.controls.scoops === 5;
    case 4:
      // Step 5 ("n = 30"): crank settled at 30 scoops per sack (σ/√30 narrowing).
      return i.settled && i.controls.scoops === 30;
    case 5:
      // Step 6 ("Any parent"): n = 30, settled, and at least two distinct grains tried.
      return i.settled && i.controls.scoops === 30 && i.seen.grainsCount >= MIN_GRAINS;
    default:
      return false;
  }
}
