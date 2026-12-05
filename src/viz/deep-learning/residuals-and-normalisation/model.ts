import { createRng } from "@/viz/kit/math/rng";

/**
 * Signal propagation through a deep stack of identical blocks, measured
 * forward (how big the activations are at each layer) and backward (how big
 * the gradient is at each layer). Each block is
 *
 *   n = LayerNorm(x) or x,   h = φ(W n),   next = x + h (residual) or h (plain)
 *
 * with W drawn from N(0, gain² / width).
 */

export type Act = "tanh" | "relu";

export interface Variant {
  residual: boolean;
  norm: boolean;
}

export const variantIds = ["plain", "norm", "residual", "both"] as const;
export type VariantId = (typeof variantIds)[number];
export const variants: Record<VariantId, Variant & { label: string }> = {
  plain: { residual: false, norm: false, label: "Plain" },
  norm: { residual: false, norm: true, label: "LayerNorm" },
  residual: { residual: true, norm: false, label: "Residual" },
  both: { residual: true, norm: true, label: "Residual + LayerNorm" },
};

export const WIDTH = 32;
export const BATCH = 16;
export const MAX_DEPTH = 100;
const EPS = 1e-5;

export interface Setup {
  width: number;
  batch: number;
  /** Standard-normal weight matrices, row-major width × width; scaled by gain/√width when used. */
  weights: Float64Array[];
  /** Inputs, batch × width, standard normal. */
  inputs: Float64Array;
  /** Fixed readout direction for the loss L = Σ_b probe · x_L[b]. */
  probe: Float64Array;
}

export function makeSetup(seed: number, depth = MAX_DEPTH, width = WIDTH, batch = BATCH): Setup {
  const rng = createRng(seed);
  const weights = Array.from({ length: depth }, () => Float64Array.from({ length: width * width }, () => rng.gaussian()));
  const inputs = Float64Array.from({ length: batch * width }, () => rng.gaussian());
  const probe = Float64Array.from({ length: width }, () => rng.gaussian() / Math.sqrt(width));
  return { width, batch, weights, inputs, probe };
}

const rms = (v: Float64Array) => {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  return Math.sqrt(s / v.length);
};

/** LayerNorm (no learned scale or shift) of each row of a batch × width array. */
export function layerNorm(x: Float64Array, width: number): { n: Float64Array; inv: Float64Array } {
  const batch = x.length / width;
  const n = new Float64Array(x.length);
  const inv = new Float64Array(batch);
  for (let b = 0; b < batch; b++) {
    let mean = 0;
    for (let j = 0; j < width; j++) mean += x[b * width + j];
    mean /= width;
    let v = 0;
    for (let j = 0; j < width; j++) v += (x[b * width + j] - mean) ** 2;
    const s = 1 / Math.sqrt(v / width + EPS);
    inv[b] = s;
    for (let j = 0; j < width; j++) n[b * width + j] = (x[b * width + j] - mean) * s;
  }
  return { n, inv };
}

/** Backward through LayerNorm: g_x = (1/σ)(g_n − mean(g_n) − n·mean(g_n ⊙ n)), row by row. */
export function layerNormBackward(n: Float64Array, inv: Float64Array, gn: Float64Array, width: number): Float64Array {
  const gx = new Float64Array(n.length);
  for (let b = 0; b < inv.length; b++) {
    let m1 = 0;
    let m2 = 0;
    for (let j = 0; j < width; j++) {
      m1 += gn[b * width + j];
      m2 += gn[b * width + j] * n[b * width + j];
    }
    m1 /= width;
    m2 /= width;
    for (let j = 0; j < width; j++) gx[b * width + j] = inv[b] * (gn[b * width + j] - m1 - n[b * width + j] * m2);
  }
  return gx;
}

export interface Result {
  /** RMS of the activations x₀ … x_L. */
  forward: number[];
  /** RMS of ∂L/∂x₀ … ∂L/∂x_L. */
  backward: number[];
  /** Final-layer activations, batch × width. */
  output: Float64Array;
  /** ∂L/∂x₀, for checking against finite differences. */
  inputGrad: Float64Array;
}

export function simulate(setup: Setup, depth: number, gain: number, act: Act, variant: Variant, inputs = setup.inputs): Result {
  const { width, weights, probe } = setup;
  const scale = gain / Math.sqrt(width);
  const batch = inputs.length / width;
  const phi = act === "tanh" ? Math.tanh : (z: number) => (z > 0 ? z : 0);
  const dphi = act === "tanh" ? (z: number) => 1 - Math.tanh(z) ** 2 : (z: number) => (z > 0 ? 1 : 0);

  const xs: Float64Array[] = [inputs];
  const ns: { n: Float64Array; inv: Float64Array }[] = [];
  const ys: Float64Array[] = [];
  for (let l = 0; l < depth; l++) {
    const x = xs[l];
    const ln = variant.norm ? layerNorm(x, width) : { n: x, inv: new Float64Array(0) };
    const W = weights[l];
    const y = new Float64Array(x.length);
    const next = new Float64Array(x.length);
    for (let b = 0; b < batch; b++) {
      for (let i = 0; i < width; i++) {
        let s = 0;
        for (let j = 0; j < width; j++) s += W[i * width + j] * ln.n[b * width + j];
        s *= scale;
        y[b * width + i] = s;
        next[b * width + i] = (variant.residual ? x[b * width + i] : 0) + phi(s);
      }
    }
    ns.push(ln);
    ys.push(y);
    xs.push(next);
  }

  // Backward from L = Σ_b probe · x_L[b].
  const grads: Float64Array[] = new Array(depth + 1);
  let g: Float64Array = new Float64Array(batch * width);
  for (let b = 0; b < batch; b++) for (let j = 0; j < width; j++) g[b * width + j] = probe[j];
  grads[depth] = g;
  for (let l = depth - 1; l >= 0; l--) {
    const W = weights[l];
    const y = ys[l];
    const gy = new Float64Array(g.length);
    for (let k = 0; k < g.length; k++) gy[k] = g[k] * dphi(y[k]);
    const gn = new Float64Array(g.length);
    for (let b = 0; b < batch; b++) {
      for (let j = 0; j < width; j++) {
        let s = 0;
        for (let i = 0; i < width; i++) s += W[i * width + j] * gy[b * width + i];
        gn[b * width + j] = s * scale;
      }
    }
    const gx = variant.norm ? layerNormBackward(ns[l].n, ns[l].inv, gn, width) : gn;
    if (variant.residual) for (let k = 0; k < gx.length; k++) gx[k] += g[k];
    g = gx;
    grads[l] = g;
  }

  return { forward: xs.map(rms), backward: grads.map(rms), output: xs[depth], inputGrad: grads[0] };
}

/** The loss the gradients are taken of, for checking. */
export function loss(setup: Setup, depth: number, gain: number, act: Act, variant: Variant, inputs: Float64Array): number {
  const out = simulate(setup, depth, gain, act, variant, inputs).output;
  let s = 0;
  for (let b = 0; b < out.length / setup.width; b++) for (let j = 0; j < setup.width; j++) s += setup.probe[j] * out[b * setup.width + j];
  return s;
}

/** Counts of values in `bins` equal bins over [lo, hi]; values outside are clamped into the end bins. */
export function histogram(values: ArrayLike<number>, lo: number, hi: number, bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  for (let i = 0; i < values.length; i++) {
    const k = Math.floor(((values[i] - lo) / (hi - lo)) * bins);
    counts[Math.max(0, Math.min(bins - 1, k))]++;
  }
  return counts;
}
