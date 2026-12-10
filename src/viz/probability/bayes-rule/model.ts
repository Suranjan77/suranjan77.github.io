export interface TestSetup {
  /** P(condition): the base rate. */
  prevalence: number;
  /** P(positive | condition). */
  sensitivity: number;
  /** P(negative | no condition). */
  specificity: number;
}

/** P(condition | positive), by Bayes' rule. */
export function posteriorPositive({ prevalence, sensitivity, specificity }: TestSetup): number {
  const truePos = sensitivity * prevalence;
  const falsePos = (1 - specificity) * (1 - prevalence);
  return truePos + falsePos === 0 ? 0 : truePos / (truePos + falsePos);
}

/** P(condition | negative). */
export function posteriorNegative({ prevalence, sensitivity, specificity }: TestSetup): number {
  const falseNeg = (1 - sensitivity) * prevalence;
  const trueNeg = specificity * (1 - prevalence);
  return falseNeg + trueNeg === 0 ? 0 : falseNeg / (falseNeg + trueNeg);
}

export interface Counts {
  truePositive: number;
  falseNegative: number;
  falsePositive: number;
  trueNegative: number;
}

/**
 * Expected head-counts in a population of n, rounded to whole people so the
 * four groups still add up to n (largest-remainder rounding).
 */
export function expectedCounts(setup: TestSetup, n = 1000): Counts {
  const { prevalence: p, sensitivity: se, specificity: sp } = setup;
  const exact = [n * p * se, n * p * (1 - se), n * (1 - p) * (1 - sp), n * (1 - p) * sp];
  const floors = exact.map(Math.floor);
  let missing = n - floors.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r);
  for (const { i } of order) {
    if (missing <= 0) break;
    floors[i]++;
    missing--;
  }
  const [truePositive, falseNegative, falsePositive, trueNegative] = floors;
  return { truePositive, falseNegative, falsePositive, trueNegative };
}

/* ------------------------------------------------------------------ */
/* Plate II: a thousand people in a grid.                              */
/* ------------------------------------------------------------------ */

/** The ruler's six stations. */
export const STATIONS = 6;
export const GRID_COLS = 40;
export const GRID_ROWS = 25;
export const POPULATION = GRID_COLS * GRID_ROWS;

/** The plate's test: 1% prevalence, 90% sensitivity, 95% specificity. */
export const BASE: TestSetup = { prevalence: 0.01, sensitivity: 0.9, specificity: 0.95 };
/** V: the commoner illness. */
export const HIGH_PREVALENCE = 0.2;

/** What a square is: ill or well, washed (positive) or not. */
export const Role = { TruePositive: 0, FalseNegative: 1, FalsePositive: 2, TrueNegative: 3 } as const;
export type Role = (typeof Role)[keyof typeof Role];

const stationOf = (p: number) => Math.max(0, Math.min(STATIONS - 1, Math.round(p * (STATIONS - 1))));

/**
 * The prevalence the plate shows at pull value p: 1% everywhere except between
 * IV and V, where pulling raises it continuously to 20%, and at V itself.
 */
export function prevalenceAt(p: number): number {
  const s4 = 3 / (STATIONS - 1), s5 = 4 / (STATIONS - 1);
  if (p <= s4) return BASE.prevalence;
  if (p <= s5) return BASE.prevalence + ((p - s4) / (s5 - s4)) * (HIGH_PREVALENCE - BASE.prevalence);
  return stationOf(p) === 4 ? HIGH_PREVALENCE : BASE.prevalence;
}

/** A seeded permutation of 0..n-1 (mulberry32 + Fisher–Yates). */
export function permutation(n: number, seed: number): number[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Which square is which. The ill are the first `ill` squares of one seeded order,
 * so raising the prevalence only adds ill squares and never moves the old ones;
 * among the ill (and among the well) the positives are the first of a second order.
 */
export function assignRoles(c: Counts, n = POPULATION, seed = 11): Uint8Array {
  const roles = new Uint8Array(n).fill(Role.TrueNegative);
  const illOrder = permutation(n, seed);
  const testRank = new Int32Array(n);
  permutation(n, seed * 7 + 3).forEach((cell, rank) => (testRank[cell] = rank));
  const nIll = c.truePositive + c.falseNegative;
  const ill = illOrder.slice(0, nIll).sort((a, b) => testRank[a] - testRank[b]);
  const well = illOrder.slice(nIll).sort((a, b) => testRank[a] - testRank[b]);
  ill.forEach((cell, i) => (roles[cell] = i < c.truePositive ? Role.TruePositive : Role.FalseNegative));
  well.forEach((cell, i) => (roles[cell] = i < c.falsePositive ? Role.FalsePositive : Role.TrueNegative));
  return roles;
}

/** The posterior as a count: ill and positive over all positive. */
export const countedPosterior = (c: Counts) => (c.truePositive + c.falsePositive === 0 ? 0 : c.truePositive / (c.truePositive + c.falsePositive));

/**
 * VI: the positives tested again, with errors independent of the first test.
 * The first posterior is the second test's prior; the counts are whole people
 * out of the positives, rounded so they still add up.
 */
export function secondTest(first: Counts, setup: TestSetup = BASE): Counts {
  const positives = first.truePositive + first.falsePositive;
  return expectedCounts({ ...setup, prevalence: countedPosterior(first) }, positives);
}
