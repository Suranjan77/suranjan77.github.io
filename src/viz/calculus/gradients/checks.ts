/* The five gates. Pure: the scene feeds them the pin's math position, the arm's
   angle and the facts it has watched; each step answers with one counted fact.
   No settled flag — these are positions and watched facts, not motions in flight. */

import { type Pt } from "./model";

/** Where the pin stands and which way the arm points when a step begins. */
export interface StepStart {
  /** The pin's place in math coordinates (WINDOW); C4 converts it to the sheet. */
  pin: Pt;
  /** The sighting arm's angle in degrees; 0 points east. Every step starts east. */
  theta: number;
}

export const START: readonly StepStart[] = [
  { pin: { x: -1, y: -0.8 }, theta: 0 },  // 1. Slices give partials — the south shoulder
  { pin: { x: 0.6, y: 0.4 }, theta: 0 },  // 2. Stack them into the needle — mid-slope
  { pin: { x: 0, y: -1 }, theta: 0 },     // 3. The right angle — standing on height 2
  { pin: { x: 0.5, y: -0.5 }, theta: 0 }, // 4. Climb in any direction — the summit's flank
  { pin: { x: 0, y: 0 }, theta: 0 },      // 5. Follow it — below the summit
];

/** What the scene has watched since the step began; tolerances pinned in this file. */
export interface Seen {
  /** Contour stretches walked along: the height held within 0.05 of a multiple of
   *  0.5 while the pin moved continuously by at least 0.25. Counted. */
  along: number;
  /** The pin came within REACH of the summit benchmark (1, −1). */
  summit: boolean;
  /** The pin came within REACH of the pit benchmark (−1, 1). */
  pit: boolean;
  /** The arm swung within 2° of the needle — the climb reached |∇f|. */
  maxClimb: boolean;
  /** The arm swung within 2° of straight down the fall line — −|∇f|. */
  minClimb: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { pin: Pt; theta: number };
  seen: Seen;
}

/** How close counts as "at", in math units — the summit and pit country. Exported so
 *  the frame (C4) watches the pin into the same country the gate answers with. */
export const REACH = 0.3;
/** How far the pin must rise east and north for the strips to show their work. */
const WALK = 0.2;

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0: {
      const s = START[0].pin; // the walk is measured from step 1's own start
      return i.controls.pin.x - s.x >= WALK - 1e-9 && i.controls.pin.y - s.y >= WALK - 1e-9;
    }
    case 1:
      return Math.hypot(i.controls.pin.x - 1, i.controls.pin.y + 1) <= REACH;
    case 2:
      return i.seen.along >= 1;
    case 3:
      return i.seen.maxClimb && i.seen.minClimb;
    case 4:
      return i.seen.summit && i.seen.pit;
    default:
      return false;
  }
}
