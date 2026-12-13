/**
 * A one-hidden-layer ReLU network on one input, written as a line plus
 * hinges: f(x) = b + m·x + Σ aₖ·ReLU(x − cₖ). Each hidden unit is a hinge at
 * cₖ; its output weight aₖ is how much the slope changes there. (Any unit
 * ReLU(w·x + β) with w ≠ 0 is |w|·ReLU(±(x − c)), and a left-facing hinge is
 * a right-facing one plus a line, so this form loses nothing.)
 */

export const X_RANGE: readonly [number, number] = [-3, 3];
export const SAMPLES = 121;
const KINK_MARGIN = 0.05;

export const targetIds = ["wave", "bump", "step"] as const;
export type TargetId = (typeof targetIds)[number];

export const targets: Record<TargetId, { label: string; f: (x: number) => number }> = {
  wave: { label: "Wave", f: (x) => Math.sin(1.3 * x) + 0.3 * x },
  bump: { label: "Bump", f: (x) => 1.6 * Math.exp(-x * x) - 0.4 },
  step: { label: "Step", f: (x) => 0.9 * Math.tanh(4 * x) },
};

/** Evenly spaced sample inputs across X_RANGE. */
export const sampleXs = (n = SAMPLES) =>
  Array.from({ length: n }, (_, i) => X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / (n - 1));

export const relu = (z: number) => (z > 0 ? z : 0);

export interface Network {
  kinks: readonly number[];
  /** Output weight of each hinge: the change of slope at its kink. */
  weights: readonly number[];
  slope: number;
  bias: number;
}

export interface GapSample {
  x: number;
  /** Signed residual: gauge(x) − target(x). */
  gap: number;
}

export function evaluate(net: Network, x: number): number {
  let y = net.bias + net.slope * x;
  for (let k = 0; k < net.kinks.length; k++) y += net.weights[k] * relu(x - net.kinks[k]);
  return y;
}

/**
 * The fitted hinge sum at x for a chosen set of kinks against target f:
 * solves the output layer by least squares and evaluates f̂(x).
 */
export function hingeSum(
  kinks: readonly number[],
  x: number,
  f: (x: number) => number = targets.wave.f,
  xs = sampleXs(),
): number {
  return evaluate(fitOutputLayer(kinks, f, xs), x);
}

/** Solves A·v = r for a symmetric positive-definite A by Gaussian elimination with partial pivoting. */
export function solveLinear(A: number[][], r: number[]): number[] {
  const n = r.length;
  const m = A.map((row, i) => [...row, r[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    const p = m[col][col] || 1e-12;
    for (let row = col + 1; row < n; row++) {
      const k = m[row][col] / p;
      if (k === 0) continue;
      for (let j = col; j <= n; j++) m[row][j] -= k * m[col][j];
    }
  }
  const v = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let s = m[row][n];
    for (let j = row + 1; j < n; j++) s -= m[row][j] * v[j];
    v[row] = s / (m[row][row] || 1e-12);
  }
  return v;
}

/**
 * For fixed kinks the network is linear in (b, m, a₁…aₖ), so the output
 * layer that minimises squared error has a closed form: least squares on the
 * features [1, x, ReLU(x − c₁), …]. A tiny ridge keeps coincident kinks solvable.
 */
export function fitOutputLayer(kinks: readonly number[], f: (x: number) => number, xs = sampleXs(), ridge = 1e-8): Network {
  const d = kinks.length + 2;
  const A = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  const r = new Array<number>(d).fill(0);
  const phi = new Array<number>(d);
  for (const x of xs) {
    phi[0] = 1;
    phi[1] = x;
    for (let k = 0; k < kinks.length; k++) phi[k + 2] = relu(x - kinks[k]);
    const y = f(x);
    for (let i = 0; i < d; i++) {
      r[i] += phi[i] * y;
      for (let j = 0; j < d; j++) A[i][j] += phi[i] * phi[j];
    }
  }
  for (let i = 0; i < d; i++) A[i][i] += ridge * xs.length;
  const v = solveLinear(A, r);
  return { bias: v[0], slope: v[1], weights: v.slice(2), kinks: [...kinks] };
}

/** Mean squared error of the network against f on the samples. */
export function mse(net: Network, f: (x: number) => number, xs = sampleXs()): number {
  let total = 0;
  for (const x of xs) total += (evaluate(net, x) - f(x)) ** 2;
  return total / xs.length;
}

export function maxError(net: Network, f: (x: number) => number, xs = sampleXs()): number {
  let worst = 0;
  for (const x of xs) worst = Math.max(worst, Math.abs(evaluate(net, x) - f(x)));
  return worst;
}

/** Signed residual gauge(x) − target(x) at each sample point. */
export function gapsAt(net: Network, f: (x: number) => number, xs = sampleXs()): GapSample[] {
  return xs.map((x) => ({ x, gap: evaluate(net, x) - f(x) }));
}

/**
 * Crank placement: returns the interior sample x where |gap| is largest,
 * keeping clear of the range endpoints (where a hinge adds no bend) and
 * preferring a spot distinct from any already-placed kink.
 */
export function bestKink(gaps: readonly GapSample[], existing: readonly number[] = []): number {
  const lo = X_RANGE[0] + KINK_MARGIN;
  const hi = X_RANGE[1] - KINK_MARGIN;
  const interior = gaps.filter((g) => g.x >= lo && g.x <= hi);
  const pool = interior.length > 0 ? interior : gaps;
  let best = pool[0]?.x ?? 0;
  let worst = -1;
  for (const g of pool) {
    if (existing.some((c) => Math.abs(c - g.x) < 0.06)) continue;
    const a = Math.abs(g.gap);
    if (a > worst) {
      worst = a;
      best = g.x;
    }
  }
  if (worst >= 0) return best;
  for (const g of pool) {
    const a = Math.abs(g.gap);
    if (a > worst) {
      worst = a;
      best = g.x;
    }
  }
  return best;
}

/** ∂MSE/∂cₖ with the output weights held fixed: (2/n) Σ (ŷ − y)·(−aₖ)·[x > cₖ]. */
export function kinkGradient(net: Network, f: (x: number) => number, xs = sampleXs()): number[] {
  const g = new Array<number>(net.kinks.length).fill(0);
  for (const x of xs) {
    const e = evaluate(net, x) - f(x);
    for (let k = 0; k < net.kinks.length; k++) if (x > net.kinks[k]) g[k] -= e * net.weights[k];
  }
  return g.map((v) => (2 * v) / xs.length);
}

/**
 * One training step: move every kink downhill (each move capped at `maxMove`),
 * refitting the output layer exactly. Backtracking guarantees the step never
 * raises the squared error.
 */
export function trainStep(kinks: readonly number[], f: (x: number) => number, rate = 2, maxMove = 0.15, xs = sampleXs()): number[] {
  if (kinks.length === 0) return [];
  const net = fitOutputLayer(kinks, f, xs);
  const baseErr = mse(net, f, xs);
  const g = kinkGradient(net, f, xs);
  const lo = X_RANGE[0] + KINK_MARGIN;
  const hi = X_RANGE[1] - KINK_MARGIN;
  for (let scale = 1; scale >= 1 / 4096; scale *= 0.5) {
    const next = kinks.map((c, k) => {
      const move = Math.max(-maxMove, Math.min(maxMove, -rate * scale * g[k]));
      return Math.max(lo, Math.min(hi, c + move));
    });
    const nextErr = mse(fitOutputLayer(next, f, xs), f, xs);
    if (nextErr <= baseErr + 1e-12) return next;
  }
  return [...kinks];
}

/** Runs `steps` gradient-descent updates on the kink positions (default 200). */
export function trainSteps(kinks: readonly number[], f: (x: number) => number, steps = 200, xs = sampleXs()): number[] {
  let cur = [...kinks];
  for (let i = 0; i < steps; i++) cur = trainStep(cur, f, 2, 0.15, xs);
  return cur;
}

/** Where to put a new hinge: the sample with the largest error. */
export function worstPoint(net: Network, f: (x: number) => number, xs = sampleXs()): number {
  let best = xs[0];
  let worst = -1;
  for (const x of xs) {
    const e = Math.abs(evaluate(net, x) - f(x));
    if (e > worst) {
      worst = e;
      best = x;
    }
  }
  return best;
}

/**
 * Where a new hinge helps most: try every candidate kink strictly inside the
 * range, refit the output layer, and keep the one with the lowest error. (A
 * kink at an end of the range is just another line, so it can never help.)
 */
export function bestNewKink(kinks: readonly number[], f: (x: number) => number, candidates = 59, xs = sampleXs()): number {
  let best = 0;
  let bestError = Infinity;
  for (let i = 1; i <= candidates; i++) {
    const c = X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / (candidates + 1);
    const e = mse(fitOutputLayer([...kinks, c], f, xs), f, xs);
    if (e < bestError - 1e-12) {
      bestError = e;
      best = c;
    }
  }
  return best;
}

/** n kinks spread evenly across the range (strictly inside it). */
export const evenKinks = (n: number) =>
  Array.from({ length: n }, (_, i) => X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * (i + 1)) / (n + 1));
