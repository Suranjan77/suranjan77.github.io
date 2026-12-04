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
/* Beta–binomial updating.                                             */
/* ------------------------------------------------------------------ */

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** ln Γ(x) for x > 0 (Lanczos approximation, about 15 digits). */
export function logGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  const z = x - 1;
  let a = LANCZOS[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

export function betaPdf(x: number, alpha: number, beta: number): number {
  if (x <= 0 || x >= 1) {
    if ((x === 0 && alpha === 1) || (x === 1 && beta === 1)) return Math.exp(logGamma(alpha + beta) - logGamma(alpha) - logGamma(beta));
    return 0;
  }
  const logB = logGamma(alpha) + logGamma(beta) - logGamma(alpha + beta);
  return Math.exp((alpha - 1) * Math.log(x) + (beta - 1) * Math.log(1 - x) - logB);
}

export const betaMean = (alpha: number, beta: number) => alpha / (alpha + beta);
export const betaSd = (alpha: number, beta: number) => Math.sqrt((alpha * beta) / ((alpha + beta) ** 2 * (alpha + beta + 1)));

/** Posterior after h heads and t tails from a Beta(α, β) prior: Beta(α + h, β + t). */
export const updateBeta = (alpha: number, beta: number, heads: number, tails: number) => ({ alpha: alpha + heads, beta: beta + tails });

/** The central interval holding `mass` of a Beta distribution, by numerical integration. */
export function betaInterval(alpha: number, beta: number, mass = 0.9, grid = 2000): [number, number] {
  const cdf = new Float64Array(grid + 1);
  let total = 0;
  for (let i = 1; i <= grid; i++) {
    const x = (i - 0.5) / grid;
    total += betaPdf(x, alpha, beta) / grid;
    cdf[i] = total;
  }
  const lower = ((1 - mass) / 2) * total;
  const upper = (1 - (1 - mass) / 2) * total;
  let lo = 0;
  let hi = 1;
  for (let i = 1; i <= grid; i++) {
    if (cdf[i - 1] < lower && cdf[i] >= lower) lo = i / grid;
    if (cdf[i - 1] < upper && cdf[i] >= upper) hi = i / grid;
  }
  return [lo, hi];
}
