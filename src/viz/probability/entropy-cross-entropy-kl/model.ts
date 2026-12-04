/** Outcomes: the next word after “the cat sat on the …”. */
export const outcomes = ["mat", "sofa", "floor", "roof", "moon"] as const;

/** The smallest probability the model may give anything (log 0 is infinite). */
export const FLOOR = 0.001;

const log2 = (x: number) => Math.log(x) / Math.LN2;

export function normalise(weights: readonly number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  return total > 0 ? weights.map((w) => w / total) : weights.map(() => 1 / weights.length);
}

/**
 * Sets outcome i to `value` and rescales the others so everything still sums
 * to one, keeping their proportions.
 */
export function setProbability(dist: readonly number[], i: number, value: number, floor = 0): number[] {
  const v = Math.max(floor, Math.min(1 - floor * (dist.length - 1), value));
  const rest = dist.reduce((acc, x, j) => (j === i ? acc : acc + x), 0);
  return dist.map((x, j) => {
    if (j === i) return v;
    const share = rest > 0 ? x / rest : 1 / (dist.length - 1);
    return Math.max(floor, share * (1 - v));
  }).map((x, _j, arr) => x / arr.reduce((a, b) => a + b, 0));
}

/** −log₂ q: how surprised a model with belief q is to see each outcome, in bits. */
export const surprisal = (q: readonly number[]) => q.map((x) => -log2(x));

/** H(p) = −Σ p log₂ p, in bits. */
export function entropy(p: readonly number[]): number {
  return p.reduce((acc, x) => (x > 0 ? acc - x * log2(x) : acc), 0);
}

/** H(p, q) = −Σ p log₂ q: average surprise when reality is p but you expect q. */
export function crossEntropy(p: readonly number[], q: readonly number[]): number {
  return p.reduce((acc, x, i) => (x > 0 ? acc - x * log2(q[i]) : acc), 0);
}

/** KL(p ‖ q) = Σ p log₂(p / q) = H(p, q) − H(p) ≥ 0. */
export function kl(p: readonly number[], q: readonly number[]): number {
  return p.reduce((acc, x, i) => (x > 0 ? acc + x * log2(x / q[i]) : acc), 0);
}

/** 2^H(p, q): the effective number of equally likely choices the model is torn between. */
export const perplexity = (p: readonly number[], q: readonly number[]) => Math.pow(2, crossEntropy(p, q));

export const oneHot = (i: number, n = outcomes.length) => Array.from({ length: n }, (_, j) => (j === i ? 1 : 0));
