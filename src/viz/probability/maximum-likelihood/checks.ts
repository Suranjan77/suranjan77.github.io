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