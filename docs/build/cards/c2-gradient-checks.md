# Card C2: the gradients checks — five gates on walked facts

Owner: qwen. Depends on: C1.

## Goal

Replace C1's two `checks` stubs with the real per-step data: `START`, five arrival
states — where the pin stands and which way the arm points — and `checkMet`, one
counted fact per step, translated from the design's check lines. The gates are facts
about positions and watched motion, so there is no settled flag here; the scene still
checks on settle, as every plate does. This card also fixes what `seen` holds and the
tolerances behind it, so C4 can wire the scene to them without re-deriving anything.

## Read

- `docs/lessons/calculus.md` lines 80–104 — the five steps: each is a starting state
  plus a challenge, and each carries its check line ("the reader names which strip is
  which axis from the notches alone"; "the needle track the hachure weight"; "along a
  contour nothing changes"; "found both extremes by swing"; "reached a benchmark by
  needle-following alone"). These are the gates' source.
- `docs/lessons/calculus.md` lines 46–53 — the pin (`createPoint` over the map rect,
  centre start (430, 700)) and the arm (`createDial` centre on the pin, radius 90):
  the two controls `checkMet` reads, in math coordinates for the pin and degrees for
  the arm.
- `docs/build/cards/c1-gradient-model.md` lines 53–90 — the model C2 leans on:
  `WINDOW`, `Pt`, the summit (1, −1) at height 4, the pit (−1, 1), and the flat
  critical points. The gate constants live in this card's space: math units.
- `docs/build/cards/c1-gradient-model.md` lines 132–159 — the two stubs this card
  replaces wholesale (their nullable pin/theta and `Set<number>` seen are superseded;
  nothing else consumes them — the stub Scene imports neither file).
- `docs/build/cards/p2-bayes-checks.md` lines 109–113 and 115–194 — the checks-card
  pattern: the consumer contract stated once for the scene cards, and the test shape
  (an `at()` fixture, one block per step, an unknown-step block).

## Files

- Modify: `src/viz/calculus/gradients/checks.ts` (replace C1's stub whole file)
- Modify: `src/viz/calculus/gradients/checks.test.ts` (replace C1's stub whole file)

## Interface — `checks.ts`

- **Imports**: `import { type Pt } from "./model"` — a type only; the checks stay pure
  maths against C1's finished model. No runtime import, no DOM.
- **`export interface StepStart { pin: Pt; theta: number }`** — where the pin stands
  (math coordinates in `WINDOW`) and which way the arm points (degrees; 0 = east) when
  a step begins.
- **`export const START: readonly StepStart[]`** — five entries, one per step, each a
  point the design's own state names, chosen inside `WINDOW` and off every contour
  unless the step says otherwise:

  | idx | step | pin | why this point |
  | --- | --- | --- | --- |
  | 0 | Slices give partials | (−1, −0.8) | the hill's south shoulder — f = −0.112, low ground below the pit; converts to ≈ (435, 701) on the sheet, a pixel of the design's (430, 700) anchor |
  | 1 | Stack them into the needle | (0.6, 0.4) | mid-slope, height 0.448 — off every contour, and ∇f = [1.92, −2.52] does **not** point at the summit, so the challenge is real |
  | 2 | The right angle | (0, −1) | standing exactly on the height-2 contour (f(0, −1) = 2), needle due east — ∇f = [3, 0] |
  | 3 | Climb in any direction | (0.5, −0.5) | the summit's flank: f = 2.75, \|∇f\| = 2.25√2 ≈ 3.18 — steep enough to swing |
  | 4 | Follow it | (0, 0) | below the summit at height 0; following ∇f climbs to (1, −1) and reversing sinks to (−1, 1) — the two partials are independent ODEs, each converging on its benchmark |

  Every `theta` is 0: the arm starts east at every step. Unlike Bayes' wheel, no step
  depends on a carried arm angle, so the scene writes **both** pin and theta from
  `START` on **every** arrival — deep links land fully on the design's state.
- **`export interface Seen`** — what the scene has watched since the step began; the
  tolerances are pinned here so C4 implements them once:
  - `along: number` — contour stretches walked along: the pin's height held within
    **0.05** of a multiple of **0.5** while it moved continuously by at least **0.25**;
    counted, not booleans.
  - `summit: boolean` / `pit: boolean` — the pin came within **REACH = 0.3** math units
    of (1, −1) / (−1, 1).
  - `maxClimb: boolean` — the arm swung within **2°** of the needle's direction: the
    climb reached |∇f|. `minClimb: boolean` — within 2° of straight down the fall
    line: the climb reached −|∇f|.
- **`export interface CheckInputs { step: number; controls: { pin: Pt; theta: number }; seen: Seen }`**
  — no `settled`: these are positions and watched facts, not motions in flight. The
  scene checks on settle anyway (the plate pattern), but the gate never reads it.
- **The constants**: `REACH = 0.3` (math units — the summit and pit country, ≈ 74 sheet
  px across) is **exported**, because C4's frame watches the pin into the same country
  while the gate answers with it; `WALK = 0.2` (how far the pin must rise east and north
  for the strips to show their work) stays module-private. The tests use both literals.

The five rules, against the design's check lines (calculus.md 82–104):

1. *Slices give partials* — the reader walks east, then north, watching each strip →
   the pin rose by at least `WALK` in **x** and by at least `WALK` in **y** from its
   start. Direction matters: the challenge says east and north; walking west leaves
   the story, and one axis alone leaves a strip unread.
2. *Stack them into the needle* — the reader watched the needle track the hachure
   weight up to the summit → the pin stands within `REACH` of (1, −1). Standing in the
   summit country is the fact; the pit does not count for this step.
3. *The right angle* — the reader walked along a contour, then stepped across →
   `seen.along ≥ 1`: the scene watched a height hold still while the pin moved.
4. *Climb in any direction* — the reader found both extremes by swing →
   `seen.maxClimb && seen.minClimb`: the arm touched the needle's direction and its
   opposite. One extreme alone is not the challenge.
5. *Follow it* — the reader reached a benchmark by needle-following alone, then
   reversed → `seen.summit && seen.pit`: following climbs to the summit benchmark;
   reversing sinks to the pit. Both visited is the fact; where the pin stands now does
   not matter — the walk happened.

Consumer contract (C4 implements it; C2 only defines the data): on every step arrival
the scene writes the pin and the arm from `START[step]`, and feeds `seen` per the
semantics and tolerances above. The scene never plays the moment of resolution — the
gates answer to what the reader did, never to what the picture could do itself.

`checks.ts`, in full:

```ts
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
      return i.controls.pin.x - s.x >= WALK && i.controls.pin.y - s.y >= WALK;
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
```

## Tests (copy exactly)

Replace `checks.test.ts` wholesale with:

```ts
import { describe, expect, it } from "vitest";
import { checkMet, START, type CheckInputs } from "./checks";

const seen0 = { along: 0, summit: false, pit: false, maxClimb: false, minClimb: false };

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { pin: { x: -1, y: -0.8 }, theta: 0 },
  seen: { ...seen0 },
  ...over,
});

describe("START", () => {
  it("pins the five arrival states", () => {
    expect(START).toHaveLength(5);
    expect(START.map((s) => s.pin)).toEqual([
      { x: -1, y: -0.8 },
      { x: 0.6, y: 0.4 },
      { x: 0, y: -1 },
      { x: 0.5, y: -0.5 },
      { x: 0, y: 0 },
    ]);
    for (const s of START) expect(s.theta).toBe(0);
  });
});

describe("checkMet", () => {
  it("step 1 wants the pin risen east and north from its start", () => {
    expect(checkMet(at({ controls: { pin: { x: -0.8, y: -0.6 }, theta: 0 } }))).toBe(true); // WALK on both axes, exactly
    expect(checkMet(at({ controls: { pin: { x: -0.5, y: -0.3 }, theta: 0 } }))).toBe(true);
    expect(checkMet(at({ controls: { pin: { x: -0.9, y: -0.8 }, theta: 0 } }))).toBe(false); // east by only 0.1
    expect(checkMet(at({ controls: { pin: { x: -1, y: -0.6 }, theta: 0 } }))).toBe(false);   // north only
    expect(checkMet(at({ controls: { pin: { x: -1.2, y: -0.6 }, theta: 0 } }))).toBe(false); // west, not east
  });

  it("step 2 wants the pin in the summit country — the pit does not count", () => {
    expect(checkMet(at({ step: 1, controls: { pin: { x: 1, y: -1 }, theta: 0 } }))).toBe(true);
    expect(checkMet(at({ step: 1, controls: { pin: { x: 1.2, y: -1.2 }, theta: 0 } }))).toBe(true); // 0.283 ≤ REACH
    expect(checkMet(at({ step: 1, controls: { pin: { x: 1.4, y: -1.4 }, theta: 0 } }))).toBe(false); // 0.566 > REACH
    expect(checkMet(at({ step: 1, controls: { pin: { x: -1, y: 1 }, theta: 0 } }))).toBe(false);     // at the pit
  });

  it("step 3 wants one contour stretch walked along", () => {
    expect(checkMet(at({ step: 2, seen: { ...seen0, along: 1 } }))).toBe(true);
    expect(checkMet(at({ step: 2, seen: { ...seen0, along: 2 } }))).toBe(true);
    expect(checkMet(at({ step: 2, seen: { ...seen0 } }))).toBe(false);
  });

  it("step 4 wants both extremes found by swing", () => {
    expect(checkMet(at({ step: 3, seen: { ...seen0, maxClimb: true, minClimb: true } }))).toBe(true);
    expect(checkMet(at({ step: 3, seen: { ...seen0, maxClimb: true } }))).toBe(false);
    expect(checkMet(at({ step: 3, seen: { ...seen0, minClimb: true } }))).toBe(false);
  });

  it("step 5 wants both benchmarks reached", () => {
    expect(checkMet(at({ step: 4, seen: { ...seen0, summit: true, pit: true } }))).toBe(true);
    expect(checkMet(at({ step: 4, seen: { ...seen0, summit: true } }))).toBe(false);
    expect(checkMet(at({ step: 4, seen: { ...seen0, pit: true } }))).toBe(false);
  });

  it("says no to a step it does not know", () => {
    expect(checkMet(at({ step: 5 }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
```

Why these numbers: the five start pins are the design's own states at clean coordinates
inside `WINDOW` — idx 0 converts to ≈ (435, 701) on the sheet, a pixel of the design's
(430, 700); idx 2 stands exactly on height 2; idx 4's two flows converge on the two
benchmarks by construction. The boundary cases pin the inequalities: WALK met at
exactly 0.2 on both axes; REACH met at 0.283 and refused at 0.566; west walks refused
because the challenge says east. All pure — these tests run in the default node
environment, no jsdom docblock.

## Steps

1. Replace `checks.test.ts` with the file above. Run
    `npx vitest run src/viz/calculus/gradients/checks.test.ts` — red: the stub exports
    no `START` and its `checkMet` says no to everything.
2. Replace `checks.ts` with the source in Interface, verbatim. Same command — green:
    five arrival states, five gates, each answering to one walked fact.
3. Run the check below, then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients

COMMIT: feat(gradients): check each step on its own walked fact