# Card P81: the maximum-likelihood checks — four gates on printer-pinned facts

Owner: qwen. Depends on: P80.

## Goal

Replace P80's two `checks` stubs with the real gates for the sieve rack's four steps.
The check lines (probability.md 431–444) ask: one stub stem seen dragging the scale down;
both mesh failures performed once each; the star resting on the carve; the reader naming
which way each parameter moved under the sack. Two gates are shape facts read straight off
the controls (stub at the correct mesh; midpoint crossing with the sack weighed), one is a
pair of witnessed hand events (the mesh wheel's two extremes), and one is rest-on-the-carve
with a work clause — because the arrival state (μ = 1, σ = 0.7) already sits within
(0.15, 0.1) of the clean carve, so resting alone proves nothing. Tolerances are exported so
the scene frame (P83) and the picture cards watch into the same numbers the gates answer
with, and the bellows card (P89) inherits a descent contract every corner can reach.

## Read

- `docs/lessons/probability.md` lines 373–460 — the design. The four steps and their check
  lines are 427–444; the Control block 413–425 (carriage = μ, mesh wheel among five detents,
  map star driving both, bellows one gradient step per full press, lever picking the data);
  Honesty 446–451 (σ̂ over n; the scale weighs log-sums).
- `docs/build/cards/p80-mle-model.md` — the stubs this card replaces (`settled` and a loose
  `seen: Record<string, boolean>` in its `CheckInputs`) and the model's nine exports.
- `docs/build/cards/p2-bayes-checks.md` — START + per-step gates on counted facts; position
  facts need no settled flag.
- `docs/build/cards/p61-entropy-checks.md` — typed `Seen`, exported tolerances, gates that
  mirror the check lines one for one; the scene's seen-reset-before-writes lesson (p63).
- `src/viz/probability/maximum-likelihood/model.ts` — `logDensity`, `makeData`, `mle`; the
  fixture `makeData(18, 3)` and its clean carve (1.066111, 0.691176) are P80's pins.

## Files

- Modify: `src/viz/probability/maximum-likelihood/checks.ts` (replace stub)
- Modify: `src/viz/probability/maximum-likelihood/checks.test.ts` (replace stub)

Nothing else. The Scene stays the P80 stub until P83; no content file is touched (P82).

## Interface — `checks.ts`

Pure: imports only `logDensity`, `makeData`, `mle` from `./model`. No DOM, no engine, no
React. The mesh values were never pinned before this card — they are pinned here, because
the gates and every picture card read them from one place:

```ts
import { logDensity, makeData, mle } from "./model";

/** The rack's five meshes, finest first — the dial's detents, index 0…4. MESHES[1] is the
 *  correct mesh: the data's own spread (the clean σ̂ is 0.691, its nearest detent 0.7). */
export const MESHES: readonly number[] = [0.4, 0.7, 1.0, 1.4, 2.0];

/** Where every step begins: carriage mid-rail (μ = 1), the correct mesh hung, the day's
 *  heaps only — the sack waits off the axis until the lever calls it in. The scene writes
 *  this on every arrival and resets the seen flags before writing (p63's lesson). */
export const START = { mu: 1, meshIndex: 1, outlier: false };

/** A stem counts as a stub when its density is at most STUB_RATIO of the tallest. On the
 *  correct mesh the ratio drops below this past μ = 0.54 / 1.48 (printer), and by then the
 *  scale's log-sum has fallen 3.1–5.2 nats — a beam tip no reader can miss. */
export const STUB_RATIO = 0.05;

/** Slack around MESHES[1] for "the correct mesh is hung": admits float dust and a map drag
 *  near 0.7, rejects both neighbouring detents (0.4 is 0.3 away, 1.0 is 0.25 away). */
export const MESH_SLACK = 0.05;

/** "The star rests on the carve": within MU_TOL / SIG_TOL of the weighed data's MLE. */
export const MU_TOL = 0.15;
export const SIG_TOL = 0.1;

const HONEST = makeData(18, 3);               // the day's heaps — P80's fixture
const HEAPS_AND_SACK = makeData(28, 3, true); // ten more honest heaps and the stray sack
const CLEAN_CARVE = mle(HONEST);              // (1.0661, 0.6912)
const PULLED_CARVE = mle(HEAPS_AND_SACK);     // (1.1266, 0.9220)
const MID_MU = (CLEAN_CARVE.mu + PULLED_CARVE.mu) / 2;              // 1.0963
const MID_SIG = (CLEAN_CARVE.sigma + PULLED_CARVE.sigma) / 2;       // 0.8066

/** The day being weighed: the lever picks the heaps, and the gates follow it. */
const dataFor = (outlier: boolean): readonly number[] => (outlier ? HEAPS_AND_SACK : HONEST);

/** True when the weakest stem is a stub: exp(log-density gap) ≤ STUB_RATIO. */
function hasStub(xs: readonly number[], mu: number, sigma: number): boolean {
  let lo = Infinity;
  let hi = -Infinity;
  for (const x of xs) {
    const d = logDensity(x, mu, sigma);
    if (d < lo) lo = d;
    if (d > hi) hi = d;
  }
  return Math.exp(lo - hi) <= STUB_RATIO;
}

export interface Seen {
  /** The mesh wheel turned by hand to the coarsest detent (index 4, σ = 2.0). */
  coarseSeen: boolean;
  /** The mesh wheel turned by hand to the finest detent (index 0, σ = 0.4). */
  fineSeen: boolean;
  /** The furrow-map star dragged by the reader's hand. */
  starDragged: boolean;
  /** One full press of the bellows completed — one clipped gradient step down. */
  bellowsPressed: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { mu: number; sigma: number; outlier: boolean };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      // "one stub stem in the tail drag the whole scale down": the correct mesh hung, and
      // a stub exists. The scale's drop needs no clause — with σ fixed it is the exact
      // quadratic n(μ−μ̂)²/(2σ²): 3.1 nats at the near crossing, 5.2 at the far one.
      return (
        Math.abs(i.controls.sigma - MESHES[1]) <= MESH_SLACK &&
        hasStub(dataFor(i.controls.outlier), i.controls.mu, i.controls.sigma)
      );
    case 1:
      // "both failures performed once each": the coarse extreme thinned nearly every stem
      // and the fine extreme made the outer heaps vanish (printer, below — read the
      // honesty note before writing any prose about this step).
      return i.seen.coarseSeen && i.seen.fineSeen;
    case 2: {
      // "the star rests on the carve": at rest, on the weighed data's MLE, and the reader
      // did it — a hand on the map or one full press of the bellows. The arrival state
      // already sits within tolerance, so the work clause is what makes resting mean
      // something; without it the step would pass untouched.
      if (!i.settled) return false;
      const best = mle(dataFor(i.controls.outlier));
      return (
        Math.abs(i.controls.mu - best.mu) <= MU_TOL &&
        Math.abs(i.controls.sigma - best.sigma) <= SIG_TOL &&
        (i.seen.starDragged || i.seen.bellowsPressed)
      );
    }
    case 3: {
      // "names which way each parameter moved and why": the sack weighed, at rest, and
      // both parameters past the midpoint between the clean and pulled carves — μ slid
      // toward 4.6 and σ coarsened to cover it. The clean carve fails on both (its μ is
      // 0.030 short of MID_MU). The *why* — σ̂ over n, one bad heap fattening the spread —
      // is the lesson's prose (P82), not a gate.
      if (!i.settled || !i.controls.outlier) return false;
      return i.controls.mu >= MID_MU && i.controls.sigma >= MID_SIG;
    }
    default:
      return false;
  }
}
```

The four gates against the design's check lines (probability.md 431–444):

1. **"the reader sees one stub stem in the tail drag the whole scale down"** — a shape fact,
   no settled flag (bayes step-1 precedent: position is not motion). At the arrival state
   the ratio is 0.204, above STUB_RATIO; sliding μ past 0.54 or 1.48 on the hung mesh drops
   it below, and the scale's log-sum falls with it — the drop is exactly
   `n(μ−μ̂)²/(2σ²)`, so 5.9 nats at μ = 0.5 and 3.1 at the near crossing. The mesh clause
   blocks the cheap pass: at the fine detent the ratio is 0.008 at the arrival state, but a
   stub there is many stems at once, not "one stub stem in the tail".
2. **"both failures performed once each"** — two witnessed hand events on the wheel's
   extremes (index 4 coarse, index 0 fine); START re-hangs the correct mesh on arrival, so
   only a hand turn can raise them. **Honesty correction for P82/P86 prose:** the design
   says "too coarse a mesh and every stem is thin" — printer says 15 of 18 at the carve,
   not all: the three tail heaps (−0.24, 2.25, −0.12) get *thicker* under σ = 2 (the flip
   sits beyond d ≈ 1.195 from μ̂), and that thickening is precisely the covering mechanism
   step 4 exploits. The prose must say nearly every stem, never every stem. The fine failure
   is exactly as designed: the outer heaps' stems read 0.5–1.3% of the tallest — vanished.
3. **"the star rests on the carve"** — settled + within (MU_TOL, SIG_TOL) of `mle` of the
   weighed data + (`starDragged` or `bellowsPressed`). The work clause is load-bearing:
   printer confirms (1, 0.7) is already |0.066| and |0.009| from the clean carve.
   **Descent contract for P89** (this card pins the numbers P89 must implement, not the
   implementation): one press = rate 0.3 on the average-NLL gradient, per-press clipped to
   μ ± 0.5 and σ ± 0.15, σ floored at 0.1. Printer sweep: every rail end × every detent
   reaches within tolerance — worst corner (−4, 2.0) in 46 presses, the fine-mesh corners
   in ≤ 19, and the arrival state (1, 0.7) in **1 press** (the gradient there is tiny, so
   clipping never engages: μ += 0.0405, σ −= 0.0069 lands at (1.0405, 0.6931)). Without
   the clip an unclipped press at a fine mesh teleports the star (σ jumps to ≈ 111), which
   is why the clip is pinned here rather than left to P89's taste.
4. **"names which way each parameter moved and why"** — outlier on, settled, both past the
   midpoints (1.0963, 0.8066). The pulled carve passes both; the clean carve fails μ by
   0.030. Printer: descent on the sack data from the clean carve crosses the midpoint on
   press 1 and rests at press 1's neighbour; from START, press 2. The coarsened mesh really
   covers the sack: the pulled σ̂ = 0.922's nearest detent is index 2 (σ = 1.0, distance
   0.078) — P85/P88 hang one step coarser when the reader rests on the pulled estimate.

Consumer contract (P83 implements it; this card only defines the data): on every step
arrival the scene writes `START` — carriage μ = 1, mesh wheel to detent index 1, lever to
*the day's heaps* — and resets all four seen flags **before** writing, so a deep link to
any step lands on the design's numbers. Carriage, wheel and map star are one state seen
three times (probability.md 424–425): writing START writes every view of it.

## Tests (write in full, exact)

```ts
import { describe, expect, it } from "vitest";
import { checkMet, MU_TOL, MESHES, MESH_SLACK, SIG_TOL, START, type CheckInputs, type Seen } from "./checks";
import { logDensity, logLikelihood, makeData, mle } from "./model";

const none: Seen = { coarseSeen: false, fineSeen: false, starDragged: false, bellowsPressed: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { mu: 1, sigma: MESHES[1], outlier: false },
  settled: true,
  seen: none,
  ...over,
});

const HONEST = makeData(18, 3);            // the plate's fixture: the day's heaps
const CLEAN = mle(HONEST);                 // where the maths puts them: (1.0661, 0.6912)
const PULLED = mle(makeData(28, 3, true)); // ten more heaps and the sack: (1.1266, 0.9220)

describe("START", () => {
  it("pins the arrival state every step begins from", () => {
    expect(START.mu).toBe(1);          // mid-rail
    expect(START.meshIndex).toBe(1);   // the correct mesh, MESHES[1] = 0.7
    expect(START.outlier).toBe(false); // the sack waits off the axis
  });
});

describe("step 1 — one stub stem drags the whole scale down", () => {
  it("the arrival state is not yet a stub", () => {
    expect(checkMet(at())).toBe(false); // ratio at (1, 0.7) is 0.204, above STUB_RATIO
  });

  it("sliding past either crossing shows the stub — and motion is not required", () => {
    const left = { mu: 0.5, sigma: MESHES[1], outlier: false };
    expect(checkMet(at({ controls: left }))).toBe(true);
    expect(checkMet(at({ settled: false, controls: left }))).toBe(true);
    expect(checkMet(at({ controls: { mu: 1.6, sigma: MESHES[1], outlier: false } })).toBe(true);
  });

  it("staying near the mean keeps every stem alive", () => {
    expect(checkMet(at({ controls: { mu: 0.8, sigma: MESHES[1], outlier: false } })).toBe(false);
  });

  it("a wrong mesh never answers — coarse or fine", () => {
    expect(checkMet(at({ controls: { mu: -4, sigma: MESHES[4], outlier: false } })).toBe(false);
    expect(checkMet(at({ controls: { mu: 1, sigma: MESHES[0], outlier: false } })).toBe(false);
  });

  it("the stub state really tips the scale", () => {
    const atMean = logLikelihood(HONEST, CLEAN.mu, MESHES[1]);
    expect(atMean - logLikelihood(HONEST, 0.5, MESHES[1])).toBeGreaterThan(3);  // ≈ 5.9 nats
    expect(atMean - logLikelihood(HONEST, 1.48, MESHES[1])).toBeGreaterThan(2.5); // ≈ 3.1 nats
  });
});

describe("step 2 — both mesh failures performed once each", () => {
  it("neither extreme hung, nothing passed", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
  });

  it("each flag alone is half the check", () => {
    expect(checkMet(at({ step: 1, seen: { ...none, coarseSeen: true } })).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...none, fineSeen: true } })).toBe(false);
  });

  it("coarse then fine shuts the step", () => {
    expect(
      checkMet(at({ step: 1, seen: { ...none, coarseSeen: true, fineSeen: true } })),
    ).toBe(true);
  });

  it("the coarse failure is real — nearly every stem thins, three tails thicken", () => {
    let thinner = 0;
    let tallCoarse = -Infinity;
    let tallCorrect = -Infinity;
    for (const x of HONEST) {
      const dc = Math.exp(logDensity(x, CLEAN.mu, MESHES[4]));
      const dw = Math.exp(logDensity(x, CLEAN.mu, MESHES[1]));
      if (dc < dw) thinner++;
      tallCoarse = Math.max(tallCoarse, dc);
      tallCorrect = Math.max(tallCorrect, dw);
    }
    expect(thinner).toBeGreaterThanOrEqual(14);         // printer: 15 of 18
    expect(tallCoarse / tallCorrect).toBeLessThan(0.4); // printer: 0.350
  });

  it("the fine failure is real — the outer heaps' stems vanish", () => {
    let tallest = -Infinity;
    for (const x of HONEST) tallest = Math.max(tallest, logDensity(x, CLEAN.mu, MESHES[0]));
    const outer = [Math.min(...HONEST), Math.max(...HONEST)];
    for (const x of outer) {
      expect(Math.exp(logDensity(x, CLEAN.mu, MESHES[0]) - tallest)).toBeLessThan(0.02); // 0.0048 / 0.0125
    }
  });
});

describe("step 3 — the star rests on the carve", () => {
  it("the arrival state is already close enough — resting proves nothing without work", () => {
    expect(checkMet(at({ step: 2 }))).toBe(false); // (1, 0.7) sits within (0.15, 0.1) of the carve
  });

  it("a hand on the map star, at rest on the carve, shuts the step", () => {
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(true);
  });

  it("one full bellows press is the other witness", () => {
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, bellowsPressed: true },
      })),
    ).toBe(true);
  });

  it("the star must be at rest", () => {
    expect(
      checkMet(at({
        step: 2,
        settled: false,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
  });

  it("a star anywhere else is not on the carve", () => {
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: -4, sigma: MESHES[1], outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu + MU_TOL + 0.01, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma + SIG_TOL + 0.01, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
  });
});

describe("step 4 — which way each parameter moved", () => {
  it("without the sack weighed, nothing has moved toward it", () => {
    expect(checkMet(at({ step: 3, controls: { mu: PULLED.mu, sigma: PULLED.sigma, outlier: false } })).toBe(false);
  });

  it("the clean estimate cannot pass — the sack pulls both parameters up", () => {
    expect(CLEAN.mu).toBeLessThan((CLEAN.mu + PULLED.mu) / 2);
    expect(CLEAN.sigma).toBeLessThan((CLEAN.sigma + PULLED.sigma) / 2);
    expect(checkMet(at({ step: 3, controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: true } })).toBe(false);
  });

  it("past the midpoint, at rest, with the sack weighed, the move is witnessed", () => {
    expect(checkMet(at({ step: 3, controls: { mu: PULLED.mu, sigma: PULLED.sigma, outlier: true } })).toBe(true);
  });

  it("the move must have happened and settled", () => {
    expect(
      checkMet(at({ step: 3, settled: false, controls: { mu: PULLED.mu, sigma: PULLED.sigma, outlier: true } })),
    ).toBe(false);
  });

  it("the coarsened mesh really covers the sack: detent 2 is nearest", () => {
    expect(Math.abs(MESHES[2] - PULLED.sigma)).toBeLessThan(Math.abs(MESHES[1] - PULLED.sigma)); // 0.078 vs 0.231
  });
});

describe("out of range", () => {
  it("no step beyond three answers yes", () => {
    expect(checkMet(at({ step: 4, seen: { ...none, coarseSeen: true, fineSeen: true } })).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
```

Every literal above is printer-verified (`print-mle2/3.mjs` against the pinned model):
clean carve (1.066111, 0.691176); pulled carve (1.126552, 0.921967); stub crossings at
μ = 0.54 / 1.48 with 3.1–5.2 nats of scale drop; ratio 0.204 at the arrival state; coarse
mesh 15-of-18 thinned, tallest stem 0.350×, three tail heaps thickening; fine mesh outer
stems 0.0048 / 0.0125; clipped descent worst corner 46 presses, arrival state 1 press;
midpoints (1.0963, 0.8066) with the clean carve failing μ by 0.030 and detent index 2
nearest the pulled σ̂.

## Behaviour checklist

- No behaviour yet: this card touches no interactive surface. The Scene still draws the P80
  stub frame; the four seen flags are specified above for P83 to wire — `coarseSeen`/`fineSeen`
  rise only when the reader's hand turns the wheel to detents 4 and 0, `starDragged` only on
  a map-handle drag, `bellowsPressed` only after one full press; all four reset before START
  is written on every arrival.
- `checks.ts` imports only `logDensity`, `makeData`, `mle` from `./model`; no DOM, no
  engine, no React.

## Steps

1. Replace `checks.test.ts` with the file above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/checks.test.ts` — red: the stub
   has no `START`, no `MESHES`, and its `checkMet` ignores the step.
2. Replace `checks.ts` with the file in Interface, verbatim. Same command — green.
3. Run the check below, then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): gate the sieve rack's four steps on printer-pinned facts