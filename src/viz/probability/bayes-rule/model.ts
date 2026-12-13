/* Pure maths for Bayes' rule — a town of households, a sieve, and the exact posterior.
   No imports at all: carries its own mulberry32 PRNG and seeded Fisher–Yates shuffle so
   every run is deterministic for its seed and unit tests never touch the canvas engine. */

export interface Town {
  prevalence: number;
  n: number;
  /** length n, in a fixed order; true = an ill household (a shuttered lot on the town plan). */
  lots: readonly boolean[];
  /** Math.round(n * prevalence); well = n - ill. */
  ill: number;
  well: number;
}

export interface Sift {
  /** Same length and order as `households`; true = tumbled through the mesh into the cart. */
  inCart: readonly boolean[];
  /** Ill through the mesh (true positives); ill who stayed home (missed, false negatives). */
  ill: number;
  missed: number;
  /** Well through the mesh (false alarms); well who stayed home (quiet). */
  well: number;
  quiet: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** Lay n households; a seeded shuffle picks which `ill` of them carry the sickness. */
export function town(prevalence: number, n = 1000, seed = 7): Town {
  const ill = Math.round(n * prevalence);
  const well = n - ill;
  const lots: boolean[] = new Array<boolean>(n).fill(false);
  for (let i = 0; i < ill; i++) lots[i] = true;
  shuffle(lots, mulberry32(seed));
  return { prevalence, n, lots, ill, well };
}

/** Run a town (or a cart's households) through the sieve once. */
export function sift(households: readonly boolean[], sensitivity = 0.9, specificity = 0.95, seed = 1): Sift {
  const illIdx: number[] = [];
  const wellIdx: number[] = [];
  for (let i = 0; i < households.length; i++) {
    if (households[i]) illIdx.push(i);
    else wellIdx.push(i);
  }
  const rand = mulberry32(seed);
  shuffle(illIdx, rand);
  shuffle(wellIdx, rand);

  const ill = Math.round(illIdx.length * sensitivity);
  const missed = illIdx.length - ill;
  const well = Math.round(wellIdx.length * (1 - specificity));
  const quiet = wellIdx.length - well;

  const inCart: boolean[] = new Array<boolean>(households.length).fill(false);
  for (let i = 0; i < ill; i++) inCart[illIdx[i]] = true;
  for (let i = 0; i < well; i++) inCart[wellIdx[i]] = true;

  return { inCart, ill, missed, well, quiet };
}

/** P(ill | positive), exact: s·p / (s·p + (1−q)(1−p)), 0 when the denominator is 0. */
export function posterior(prevalence: number, sensitivity: number, specificity: number): number {
  const num = sensitivity * prevalence;
  const den = num + (1 - specificity) * (1 - prevalence);
  return den === 0 ? 0 : num / den;
}
