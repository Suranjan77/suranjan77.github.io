import { createRng, type Rng } from "@/viz/kit/math/rng";

/**
 * A small autoencoder and variational autoencoder, written out by hand and
 * trained in the browser on 8 × 8 pictures of three kinds: horizontal bars,
 * vertical bars and rings, each with one continuous factor (position or radius).
 *
 * Encoder: x (64) → tanh (H) → μ (2) [and log σ² (2) for the VAE]
 * Decoder: z (2) → tanh (H) → sigmoid (64)
 */

export const SIDE = 8;
export const PIXELS = SIDE * SIDE;
export const LATENT = 2;
export const HIDDEN = 24;

export const kindLabels = ["horizontal bar", "vertical bar", "ring"] as const;

/** One picture: kind 0/1 put a soft bar at row/column f; kind 2 a ring of radius f. */
export function render(kind: number, f: number): Float64Array {
  const img = new Float64Array(PIXELS);
  const c = (SIDE - 1) / 2;
  for (let r = 0; r < SIDE; r++) {
    for (let col = 0; col < SIDE; col++) {
      const d = kind === 0 ? r - f : kind === 1 ? col - f : Math.hypot(r - c, col - c) - f;
      img[r * SIDE + col] = Math.exp(-(d * d) / (2 * 0.55 * 0.55));
    }
  }
  return img;
}

export interface Dataset {
  n: number;
  /** n × 64, row-major. */
  images: Float64Array;
  kinds: number[];
}

export function makeData(seed: number, perKind = 40): Dataset {
  const rng = createRng(seed);
  const kinds: number[] = [];
  const images = new Float64Array(3 * perKind * PIXELS);
  let k = 0;
  for (let kind = 0; kind < 3; kind++) {
    for (let i = 0; i < perKind; i++) {
      const f = kind === 2 ? rng.uniform(1.2, 3.3) : rng.uniform(0.8, 6.2);
      images.set(render(kind, f), k * PIXELS);
      kinds.push(kind);
      k++;
    }
  }
  return { n: k, images, kinds };
}

/* ------------------------------------------------------------------ */
/* Network                                                             */
/* ------------------------------------------------------------------ */

/** Weight matrices are row-major out × in. */
export interface Net {
  We: Float64Array; be: Float64Array; // HIDDEN × 64
  Wm: Float64Array; bm: Float64Array; // 2 × HIDDEN
  Wv: Float64Array; bv: Float64Array; // 2 × HIDDEN (log-variance; unused by the plain autoencoder)
  Wd: Float64Array; bd: Float64Array; // HIDDEN × 2
  Wo: Float64Array; bo: Float64Array; // 64 × HIDDEN
}

const keys = ["We", "be", "Wm", "bm", "Wv", "bv", "Wd", "bd", "Wo", "bo"] as const;

export function initNet(seed: number): Net {
  const rng = createRng(seed);
  const mat = (out: number, inp: number) => Float64Array.from({ length: out * inp }, () => rng.gaussian() * Math.sqrt(1 / inp));
  return {
    We: mat(HIDDEN, PIXELS), be: new Float64Array(HIDDEN),
    Wm: mat(LATENT, HIDDEN), bm: new Float64Array(LATENT),
    Wv: mat(LATENT, HIDDEN).map((v) => v * 0.1), bv: new Float64Array(LATENT),
    Wd: mat(HIDDEN, LATENT), bd: new Float64Array(HIDDEN),
    Wo: mat(PIXELS, HIDDEN), bo: new Float64Array(PIXELS),
  };
}

const zeros = (net: Net): Net => Object.fromEntries(keys.map((k) => [k, new Float64Array(net[k].length)])) as unknown as Net;

/** Y (n × out) = X (n × in) · Wᵀ + b. */
function dense(W: Float64Array, b: Float64Array, X: Float64Array, n: number, inp: number, out: number): Float64Array {
  const Y = new Float64Array(n * out);
  for (let s = 0; s < n; s++) {
    for (let o = 0; o < out; o++) {
      let v = b[o];
      const row = o * inp;
      const x = s * inp;
      for (let i = 0; i < inp; i++) v += W[row + i] * X[x + i];
      Y[s * out + o] = v;
    }
  }
  return Y;
}

/** Accumulates dW += dYᵀX and db += Σ dY, and returns dX = dY · W. */
function denseBack(W: Float64Array, X: Float64Array, dY: Float64Array, dW: Float64Array, db: Float64Array, n: number, inp: number, out: number, needDX = true): Float64Array {
  const dX = needDX ? new Float64Array(n * inp) : new Float64Array(0);
  for (let s = 0; s < n; s++) {
    for (let o = 0; o < out; o++) {
      const g = dY[s * out + o];
      if (g === 0) continue;
      db[o] += g;
      const row = o * inp;
      const x = s * inp;
      for (let i = 0; i < inp; i++) {
        dW[row + i] += g * X[x + i];
        if (needDX) dX[x + i] += g * W[row + i];
      }
    }
  }
  return dX;
}

const sigmoid = (t: number) => (t >= 0 ? 1 / (1 + Math.exp(-t)) : Math.exp(t) / (1 + Math.exp(t)));
const softplus = (t: number) => (t > 0 ? t + Math.log1p(Math.exp(-t)) : Math.log1p(Math.exp(t)));

export function encode(net: Net, X: Float64Array, n: number) {
  const pre = dense(net.We, net.be, X, n, PIXELS, HIDDEN);
  const h = pre.map(Math.tanh);
  return { h, mu: dense(net.Wm, net.bm, h, n, HIDDEN, LATENT), logvar: dense(net.Wv, net.bv, h, n, HIDDEN, LATENT) };
}

export function decode(net: Net, Z: Float64Array, n: number) {
  const g = dense(net.Wd, net.bd, Z, n, LATENT, HIDDEN).map(Math.tanh);
  const logits = dense(net.Wo, net.bo, g, n, HIDDEN, PIXELS);
  return { g, logits, out: logits.map(sigmoid) };
}

export const decodeOne = (net: Net, z: readonly [number, number]) => decode(net, Float64Array.from(z), 1).out;

export interface LossParts {
  /** Mean over the batch of the summed per-pixel cross-entropy. */
  recon: number;
  /** Mean over the batch of KL(q(z|x) ‖ N(0, I)); zero for the plain autoencoder. */
  kl: number;
}

/**
 * Loss and gradients for one batch. `eps` (n × 2 standard-normal draws)
 * drives the reparameterisation z = μ + σ·ε; it is ignored when `variational` is false.
 */
export function lossAndGrads(net: Net, X: Float64Array, n: number, variational: boolean, beta: number, eps: Float64Array): LossParts & { grads: Net } {
  const enc = encode(net, X, n);
  const z = new Float64Array(n * LATENT);
  const sd = new Float64Array(n * LATENT);
  let kl = 0;
  for (let k = 0; k < n * LATENT; k++) {
    if (variational) {
      sd[k] = Math.exp(0.5 * enc.logvar[k]);
      z[k] = enc.mu[k] + sd[k] * eps[k];
      kl += 0.5 * (enc.mu[k] ** 2 + sd[k] ** 2 - 1 - enc.logvar[k]);
    } else z[k] = enc.mu[k];
  }
  const dec = decode(net, z, n);
  let recon = 0;
  const dLogits = new Float64Array(n * PIXELS);
  for (let k = 0; k < n * PIXELS; k++) {
    const a = dec.logits[k];
    recon += X[k] * softplus(-a) + (1 - X[k]) * softplus(a);
    dLogits[k] = (dec.out[k] - X[k]) / n;
  }

  const grads = zeros(net);
  const dG = denseBack(net.Wo, dec.g, dLogits, grads.Wo, grads.bo, n, HIDDEN, PIXELS);
  for (let k = 0; k < dG.length; k++) dG[k] *= 1 - dec.g[k] ** 2;
  const dZ = denseBack(net.Wd, z, dG, grads.Wd, grads.bd, n, LATENT, HIDDEN);
  const dMu = new Float64Array(n * LATENT);
  const dLv = new Float64Array(n * LATENT);
  for (let k = 0; k < n * LATENT; k++) {
    dMu[k] = dZ[k] + (variational ? (beta * enc.mu[k]) / n : 0);
    if (variational) dLv[k] = dZ[k] * eps[k] * 0.5 * sd[k] + (beta * 0.5 * (sd[k] ** 2 - 1)) / n;
  }
  const dH = denseBack(net.Wm, enc.h, dMu, grads.Wm, grads.bm, n, HIDDEN, LATENT);
  if (variational) {
    const dH2 = denseBack(net.Wv, enc.h, dLv, grads.Wv, grads.bv, n, HIDDEN, LATENT);
    for (let k = 0; k < dH.length; k++) dH[k] += dH2[k];
  }
  for (let k = 0; k < dH.length; k++) dH[k] *= 1 - enc.h[k] ** 2;
  denseBack(net.We, X, dH, grads.We, grads.be, n, PIXELS, HIDDEN, false);
  return { recon: recon / n, kl: kl / n, grads };
}

/** The scalar the gradients above are gradients of. */
export const objective = (parts: LossParts, beta: number) => parts.recon + beta * parts.kl;

/* ------------------------------------------------------------------ */
/* Training                                                            */
/* ------------------------------------------------------------------ */

export interface Trainer {
  net: Net;
  steps: number;
  variational: boolean;
  beta: number;
  last: LossParts;
  /** Runs k Adam steps on the whole dataset. */
  run(k: number): void;
}

export function createTrainer(data: Dataset, variational: boolean, seed: number, beta = 1, rate = 0.01): Trainer {
  const net = initNet(seed);
  const rng: Rng = createRng(seed ^ 0x9e3779b9);
  const m = zeros(net);
  const v = zeros(net);
  const eps = new Float64Array(data.n * LATENT);
  const trainer: Trainer = {
    net,
    steps: 0,
    variational,
    beta,
    last: { recon: NaN, kl: 0 },
    run(k) {
      for (let s = 0; s < k; s++) {
        for (let i = 0; i < eps.length; i++) eps[i] = variational ? rng.gaussian() : 0;
        const { recon, kl, grads } = lossAndGrads(net, data.images, data.n, variational, beta, eps);
        trainer.last = { recon, kl };
        trainer.steps++;
        const t = trainer.steps;
        const c1 = 1 - 0.9 ** t;
        const c2 = 1 - 0.999 ** t;
        for (const key of keys) {
          const p = net[key];
          const g = grads[key];
          const mk = m[key];
          const vk = v[key];
          for (let i = 0; i < p.length; i++) {
            mk[i] = 0.9 * mk[i] + 0.1 * g[i];
            vk[i] = 0.999 * vk[i] + 0.001 * g[i] * g[i];
            p[i] -= (rate * (mk[i] / c1)) / (Math.sqrt(vk[i] / c2) + 1e-8);
          }
        }
      }
    },
  };
  return trainer;
}

/* ------------------------------------------------------------------ */
/* Reading the latent map                                              */
/* ------------------------------------------------------------------ */

/** Each training image's code (μ), and for the VAE its σ. */
export function codes(net: Net, data: Dataset) {
  const { mu, logvar } = encode(net, data.images, data.n);
  return { mu, sd: logvar.map((lv) => Math.exp(0.5 * lv)) };
}

/** Root-mean-square pixel distance from an image to the nearest training image. */
export function nearestDistance(img: Float64Array, data: Dataset): number {
  let best = Infinity;
  for (let s = 0; s < data.n; s++) {
    let d = 0;
    for (let i = 0; i < PIXELS; i++) d += (img[i] - data.images[s * PIXELS + i]) ** 2;
    best = Math.min(best, d);
  }
  return Math.sqrt(best / PIXELS);
}

/** Bounding box of the codes, padded by `pad` on each side. */
export function codeBounds(mu: Float64Array, pad = 0.15): [[number, number], [number, number]] {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let k = 0; k < mu.length; k += 2) {
    x0 = Math.min(x0, mu[k]); x1 = Math.max(x1, mu[k]);
    y0 = Math.min(y0, mu[k + 1]); y1 = Math.max(y1, mu[k + 1]);
  }
  const span = Math.max(x1 - x0, y1 - y0, 1e-6);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const half = span * (0.5 + pad);
  return [[cx - half, cx + half], [cy - half, cy + half]];
}

/** The point on a g × g grid over the box whose decoding is furthest from every real image: the biggest hole. */
export function biggestHole(net: Net, data: Dataset, box: [[number, number], [number, number]], g = 15): { z: [number, number]; distance: number } {
  let best: [number, number] = [0, 0];
  let worst = -1;
  for (let i = 0; i < g; i++) {
    for (let j = 0; j < g; j++) {
      const z: [number, number] = [box[0][0] + ((box[0][1] - box[0][0]) * (i + 0.5)) / g, box[1][0] + ((box[1][1] - box[1][0]) * (j + 0.5)) / g];
      const d = nearestDistance(decodeOne(net, z), data);
      if (d > worst) {
        worst = d;
        best = z;
      }
    }
  }
  return { z: best, distance: worst };
}

/** Mean nearest-image distance of decodings over a g × g grid spanning the box. */
export function mapQuality(net: Net, data: Dataset, box: [[number, number], [number, number]], g = 9): number {
  let total = 0;
  for (let i = 0; i < g; i++) {
    for (let j = 0; j < g; j++) {
      const z: [number, number] = [box[0][0] + ((box[0][1] - box[0][0]) * (i + 0.5)) / g, box[1][0] + ((box[1][1] - box[1][0]) * (j + 0.5)) / g];
      total += nearestDistance(decodeOne(net, z), data);
    }
  }
  return total / (g * g);
}
