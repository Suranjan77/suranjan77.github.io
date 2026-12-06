import { pathToFileURL } from "node:url";

/**
 * Deterministic 32-bit PRNG matching the site's mulberry32 implementation.
 */
export function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Box-Muller standard normal sampler backed by an underlying uniform RNG.
 */
export function makeNormal(rng) {
  let hasSpare = false;
  let spare = 0;
  return function () {
    if (hasSpare) {
      hasSpare = false;
      return spare;
    }
    const u = Math.max(1e-12, rng());
    const v = rng();
    const r = Math.sqrt(-2 * Math.log(u));
    const theta = 2 * Math.PI * v;
    spare = r * Math.sin(theta);
    hasSpare = true;
    return r * Math.cos(theta);
  };
}

/**
 * Row-major Float64Array matrix (rows x cols).
 */
export class Mat {
  constructor(rows, cols, data = null) {
    this.rows = rows;
    this.cols = cols;
    this.data = data || new Float64Array(rows * cols);
  }

  static zeros(rows, cols) {
    return new Mat(rows, cols);
  }

  static from2D(arr) {
    const rows = arr.length;
    const cols = rows ? arr[0].length : 0;
    const m = new Mat(rows, cols);
    for (let i = 0; i < rows; i++) {
      const row = arr[i];
      const off = i * cols;
      for (let j = 0; j < cols; j++) m.data[off + j] = row[j];
    }
    return m;
  }

  fill(v) {
    this.data.fill(v);
    return this;
  }

  clone() {
    return new Mat(this.rows, this.cols, new Float64Array(this.data));
  }
}

function ensureMat(cur, rows, cols) {
  if (!cur || cur.rows !== rows || cur.cols !== cols) {
    return new Mat(rows, cols);
  }
  return cur;
}

/**
 * Dense affine layer: Y = X @ W + b
 * W is (inDim x outDim), b is (1 x outDim).
 */
export class Dense {
  constructor(inDim, outDim, rng) {
    this.inDim = inDim;
    this.outDim = outDim;
    this.W = new Mat(inDim, outDim);
    this.b = new Mat(1, outDim);
    this.dW = new Mat(inDim, outDim);
    this.db = new Mat(1, outDim);

    const limit = Math.sqrt(6 / (inDim + outDim));
    const wData = this.W.data;
    for (let i = 0; i < wData.length; i++) {
      wData[i] = (rng() * 2 - 1) * limit;
    }

    this._x = null;
    this._out = null;
    this._dIn = null;
  }

  forward(X) {
    const B = X.rows;
    const inDim = this.inDim;
    const outDim = this.outDim;
    this._x = X;
    this._out = ensureMat(this._out, B, outDim);

    const xD = X.data;
    const wD = this.W.data;
    const bD = this.b.data;
    const yD = this._out.data;

    for (let i = 0; i < B; i++) {
      const yOff = i * outDim;
      for (let j = 0; j < outDim; j++) {
        yD[yOff + j] = bD[j];
      }
      const xOff = i * inDim;
      for (let k = 0; k < inDim; k++) {
        const xik = xD[xOff + k];
        if (xik === 0) continue;
        const wOff = k * outDim;
        for (let j = 0; j < outDim; j++) {
          yD[yOff + j] += xik * wD[wOff + j];
        }
      }
    }
    return this._out;
  }

  backward(dY, needGradIn = true) {
    const X = this._x;
    const B = X.rows;
    const inDim = this.inDim;
    const outDim = this.outDim;

    const xD = X.data;
    const wD = this.W.data;
    const dyD = dY.data;
    const dwD = this.dW.data;
    const dbD = this.db.data;

    dwD.fill(0);
    dbD.fill(0);

    for (let i = 0; i < B; i++) {
      const dyOff = i * outDim;
      for (let j = 0; j < outDim; j++) {
        dbD[j] += dyD[dyOff + j];
      }
      const xOff = i * inDim;
      for (let k = 0; k < inDim; k++) {
        const xik = xD[xOff + k];
        if (xik === 0) continue;
        const wOff = k * outDim;
        for (let j = 0; j < outDim; j++) {
          dwD[wOff + j] += xik * dyD[dyOff + j];
        }
      }
    }

    if (!needGradIn) return null;

    this._dIn = ensureMat(this._dIn, B, inDim);
    const dxD = this._dIn.data;
    for (let i = 0; i < B; i++) {
      const dyOff = i * outDim;
      const dxOff = i * inDim;
      for (let k = 0; k < inDim; k++) {
        let sum = 0;
        const wOff = k * outDim;
        for (let j = 0; j < outDim; j++) {
          sum += dyD[dyOff + j] * wD[wOff + j];
        }
        dxD[dxOff + k] = sum;
      }
    }
    return this._dIn;
  }

  params() {
    return [
      { w: this.W.data, dw: this.dW.data, name: "W" },
      { w: this.b.data, dw: this.db.data, name: "b" },
    ];
  }
}

export class Tanh {
  constructor() {
    this._out = null;
    this._dIn = null;
  }

  forward(X) {
    this._out = ensureMat(this._out, X.rows, X.cols);
    const xD = X.data;
    const yD = this._out.data;
    for (let i = 0; i < xD.length; i++) {
      yD[i] = Math.tanh(xD[i]);
    }
    return this._out;
  }

  backward(dY, needGradIn = true) {
    if (!needGradIn) return null;
    this._dIn = ensureMat(this._dIn, dY.rows, dY.cols);
    const yD = this._out.data;
    const dyD = dY.data;
    const dxD = this._dIn.data;
    for (let i = 0; i < yD.length; i++) {
      const y = yD[i];
      dxD[i] = dyD[i] * (1 - y * y);
    }
    return this._dIn;
  }

  params() {
    return [];
  }
}

export class ReLU {
  constructor() {
    this._x = null;
    this._out = null;
    this._dIn = null;
  }

  forward(X) {
    this._x = X;
    this._out = ensureMat(this._out, X.rows, X.cols);
    const xD = X.data;
    const yD = this._out.data;
    for (let i = 0; i < xD.length; i++) {
      const v = xD[i];
      yD[i] = v > 0 ? v : 0;
    }
    return this._out;
  }

  backward(dY, needGradIn = true) {
    if (!needGradIn) return null;
    this._dIn = ensureMat(this._dIn, dY.rows, dY.cols);
    const xD = this._x.data;
    const dyD = dY.data;
    const dxD = this._dIn.data;
    for (let i = 0; i < xD.length; i++) {
      dxD[i] = xD[i] > 0 ? dyD[i] : 0;
    }
    return this._dIn;
  }

  params() {
    return [];
  }
}

export class Sigmoid {
  constructor() {
    this._out = null;
    this._dIn = null;
  }

  forward(X) {
    this._out = ensureMat(this._out, X.rows, X.cols);
    const xD = X.data;
    const yD = this._out.data;
    for (let i = 0; i < xD.length; i++) {
      const x = xD[i];
      if (x >= 0) {
        yD[i] = 1 / (1 + Math.exp(-x));
      } else {
        const e = Math.exp(x);
        yD[i] = e / (1 + e);
      }
    }
    return this._out;
  }

  backward(dY, needGradIn = true) {
    if (!needGradIn) return null;
    this._dIn = ensureMat(this._dIn, dY.rows, dY.cols);
    const yD = this._out.data;
    const dyD = dY.data;
    const dxD = this._dIn.data;
    for (let i = 0; i < yD.length; i++) {
      const y = yD[i];
      dxD[i] = dyD[i] * y * (1 - y);
    }
    return this._dIn;
  }

  params() {
    return [];
  }
}

export class Softmax {
  constructor() {
    this._out = null;
    this._dIn = null;
  }

  forward(X) {
    const B = X.rows;
    const D = X.cols;
    this._out = ensureMat(this._out, B, D);
    const xD = X.data;
    const yD = this._out.data;

    for (let i = 0; i < B; i++) {
      const off = i * D;
      let mx = -Infinity;
      for (let j = 0; j < D; j++) {
        if (xD[off + j] > mx) mx = xD[off + j];
      }
      let sum = 0;
      for (let j = 0; j < D; j++) {
        const e = Math.exp(xD[off + j] - mx);
        yD[off + j] = e;
        sum += e;
      }
      const inv = 1 / sum;
      for (let j = 0; j < D; j++) {
        yD[off + j] *= inv;
      }
    }
    return this._out;
  }

  backward(dY, needGradIn = true) {
    if (!needGradIn) return null;
    const B = dY.rows;
    const D = dY.cols;
    this._dIn = ensureMat(this._dIn, B, D);
    const yD = this._out.data;
    const dyD = dY.data;
    const dxD = this._dIn.data;

    for (let i = 0; i < B; i++) {
      const off = i * D;
      let dot = 0;
      for (let j = 0; j < D; j++) {
        dot += yD[off + j] * dyD[off + j];
      }
      for (let j = 0; j < D; j++) {
        dxD[off + j] = yD[off + j] * (dyD[off + j] - dot);
      }
    }
    return this._dIn;
  }

  params() {
    return [];
  }
}

/**
 * Sequential container of layers.
 */
export class Sequential {
  constructor(layers) {
    this.layers = layers;
  }

  forward(X) {
    let cur = X;
    for (let i = 0; i < this.layers.length; i++) {
      cur = this.layers[i].forward(cur);
    }
    return cur;
  }

  backward(dOut, needGradIn = false) {
    let cur = dOut;
    for (let i = this.layers.length - 1; i >= 0; i--) {
      cur = this.layers[i].backward(cur, i > 0 || needGradIn);
    }
    return cur;
  }

  params() {
    const out = [];
    for (let i = 0; i < this.layers.length; i++) {
      const ps = this.layers[i].params();
      for (let j = 0; j < ps.length; j++) {
        out.push({ ...ps[j], name: `L${i}.${ps[j].name}` });
      }
    }
    return out;
  }
}

/**
 * Mean Squared Error loss: mean over all elements (B * D).
 */
export function mseLoss(pred, target, dPredOut = null) {
  const n = pred.data.length;
  const dPred = ensureMat(dPredOut, pred.rows, pred.cols);
  const pD = pred.data;
  const tD = target.data;
  const gD = dPred.data;
  const scale = 2 / n;
  let loss = 0;
  for (let i = 0; i < n; i++) {
    const diff = pD[i] - tD[i];
    loss += diff * diff;
    gD[i] = scale * diff;
  }
  return { loss: loss / n, dOut: dPred };
}

/**
 * Binary Cross-Entropy on probabilities in (0, 1).
 * When reduceSumOverFeatures is true (default for image reconstruction / ELBO),
 * loss is summed over columns D and averaged over batch rows B.
 * Otherwise averaged over all B * D elements.
 */
export function bceLoss(
  pred,
  target,
  dPredOut = null,
  reduceSumOverFeatures = true
) {
  const B = pred.rows;
  const D = pred.cols;
  const n = B * D;
  const dPred = ensureMat(dPredOut, B, D);
  const pD = pred.data;
  const tD = target.data;
  const gD = dPred.data;
  const denom = reduceSumOverFeatures ? B : n;
  const invDenom = 1 / denom;
  const eps = 1e-12;
  let loss = 0;

  for (let i = 0; i < n; i++) {
    const y = tD[i];
    const pRaw = pD[i];
    const p = pRaw < eps ? eps : pRaw > 1 - eps ? 1 - eps : pRaw;
    loss -= y * Math.log(p) + (1 - y) * Math.log(1 - p);
    gD[i] = invDenom * (-y / p + (1 - y) / (1 - p));
  }
  return { loss: loss * invDenom, dOut: dPred };
}

/**
 * Categorical Cross-Entropy on probabilities (e.g., output of Softmax).
 * targets can be either an Int32Array / Array of class indices (length B)
 * or a one-hot Mat (B x C).
 */
export function crossEntropyLoss(probs, targets, dProbsOut = null) {
  const B = probs.rows;
  const C = probs.cols;
  const dProbs = ensureMat(dProbsOut, B, C);
  const pD = probs.data;
  const gD = dProbs.data;
  gD.fill(0);
  const invB = 1 / B;
  const eps = 1e-12;
  let loss = 0;

  if (targets instanceof Mat) {
    const tD = targets.data;
    for (let i = 0; i < pD.length; i++) {
      const y = tD[i];
      if (y !== 0) {
        const p = pD[i] < eps ? eps : pD[i];
        loss -= y * Math.log(p);
        gD[i] = (-invB * y) / p;
      }
    }
  } else {
    for (let i = 0; i < B; i++) {
      const cls = targets[i];
      const idx = i * C + cls;
      const p = pD[idx] < eps ? eps : pD[idx];
      loss -= Math.log(p);
      gD[idx] = -invB / p;
    }
  }
  return { loss: loss * invB, dOut: dProbs };
}

/**
 * Numerically stable fused Softmax + Cross-Entropy on logits (B x C).
 * targets is an Int32Array / Array of class indices (length B).
 */
export function softmaxCrossEntropyLoss(logits, targets, dLogitsOut = null) {
  const B = logits.rows;
  const C = logits.cols;
  const dLogits = ensureMat(dLogitsOut, B, C);
  const xD = logits.data;
  const gD = dLogits.data;
  const invB = 1 / B;
  let loss = 0;

  for (let i = 0; i < B; i++) {
    const off = i * C;
    let mx = -Infinity;
    for (let j = 0; j < C; j++) {
      if (xD[off + j] > mx) mx = xD[off + j];
    }
    let sum = 0;
    for (let j = 0; j < C; j++) {
      const e = Math.exp(xD[off + j] - mx);
      gD[off + j] = e;
      sum += e;
    }
    const invSum = 1 / sum;
    const cls = targets[i];
    loss += Math.log(sum) - (xD[off + cls] - mx);
    for (let j = 0; j < C; j++) {
      gD[off + j] = gD[off + j] * invSum * invB;
    }
    gD[off + cls] -= invB;
  }
  return { loss: loss * invB, dOut: dLogits };
}

/**
 * Reparameterisation + KL divergence for diagonal Gaussian VAE:
 * z = mu + exp(0.5 * logVar) * eps
 * KL = mean_batch sum_dim (-0.5 * (1 + logVar - mu^2 - exp(logVar)))
 */
export function vaeReparamForward(mu, logVar, eps, zOut = null) {
  const B = mu.rows;
  const Z = mu.cols;
  const n = B * Z;
  const zMat = ensureMat(zOut, B, Z);
  const muD = mu.data;
  const lvD = logVar.data;
  const epD = eps.data;
  const zD = zMat.data;

  let klSum = 0;
  for (let i = 0; i < n; i++) {
    const m = muD[i];
    const lv = lvD[i];
    const v = Math.exp(lv);
    const std = Math.sqrt(v);
    zD[i] = m + std * epD[i];
    klSum += -0.5 * (1 + lv - m * m - v);
  }
  return { z: zMat, kl: klSum / B };
}

export function vaeReparamBackward(
  dz,
  mu,
  logVar,
  eps,
  dMuOut = null,
  dLogVarOut = null,
  klWeight = 1
) {
  const B = mu.rows;
  const Z = mu.cols;
  const n = B * Z;
  const dMu = ensureMat(dMuOut, B, Z);
  const dLv = ensureMat(dLogVarOut, B, Z);

  const dzD = dz.data;
  const muD = mu.data;
  const lvD = logVar.data;
  const epD = eps.data;
  const dmD = dMu.data;
  const dlD = dLv.data;
  const invB = klWeight / B;

  for (let i = 0; i < n; i++) {
    const lv = lvD[i];
    const v = Math.exp(lv);
    const std = Math.sqrt(v);
    const g = dzD[i];
    dmD[i] = g + muD[i] * invB;
    dlD[i] = g * 0.5 * std * epD[i] + 0.5 * (v - 1) * invB;
  }
  return { dMu, dLogVar: dLv };
}

/**
 * Adam optimiser operating directly on parameter descriptor lists.
 */
export class Adam {
  constructor(params, { lr = 1e-3, beta1 = 0.9, beta2 = 0.999, eps = 1e-8 } = {}) {
    this.params = params;
    this.lr = lr;
    this.beta1 = beta1;
    this.beta2 = beta2;
    this.eps = eps;
    this.t = 0;
    this.state = params.map((p) => ({
      m: new Float64Array(p.w.length),
      v: new Float64Array(p.w.length),
    }));
  }

  step() {
    this.t += 1;
    const b1 = this.beta1;
    const b2 = this.beta2;
    const oneMinusB1 = 1 - b1;
    const oneMinusB2 = 1 - b2;
    const invBc1 = 1 / (1 - Math.pow(b1, this.t));
    const invBc2 = 1 / (1 - Math.pow(b2, this.t));
    const lr = this.lr;
    const eps = this.eps;

    for (let k = 0; k < this.params.length; k++) {
      const w = this.params[k].w;
      const dw = this.params[k].dw;
      const m = this.state[k].m;
      const v = this.state[k].v;
      const len = w.length;

      for (let i = 0; i < len; i++) {
        const g = dw[i];
        const mi = b1 * m[i] + oneMinusB1 * g;
        const vi = b2 * v[i] + oneMinusB2 * g * g;
        m[i] = mi;
        v[i] = vi;
        const mHat = mi * invBc1;
        const vHat = vi * invBc2;
        w[i] -= (lr * mHat) / (Math.sqrt(vHat) + eps);
      }
    }
  }
}

/**
 * Finite-difference gradient checker.
 * evalLossOnly(): returns scalar loss without mutating param arrays.
 * evalLossAndGrad(): computes loss and fills param.dw arrays.
 */
export function checkGrad(evalLossOnly, evalLossAndGrad, params, eps = 1e-6) {
  evalLossAndGrad();
  let maxRelErr = 0;
  let worst = null;
  let checked = 0;

  for (let pIdx = 0; pIdx < params.length; pIdx++) {
    const { w, dw, name = `p${pIdx}` } = params[pIdx];
    const ana = new Float64Array(dw);
    for (let i = 0; i < w.length; i++) {
      const orig = w[i];
      w[i] = orig + eps;
      const lPlus = evalLossOnly();
      w[i] = orig - eps;
      const lMinus = evalLossOnly();
      w[i] = orig;

      const fd = (lPlus - lMinus) / (2 * eps);
      const a = ana[i];
      const diff = Math.abs(a - fd);
      const denom = Math.max(1e-7, Math.abs(a), Math.abs(fd));
      const rel = diff < 1e-10 ? 0 : diff / denom;
      checked++;
      if (rel > maxRelErr) {
        maxRelErr = rel;
        worst = { name, idx: i, analytic: a, fd, rel };
      }
    }
  }
  return { maxRelErr, checked, worst };
}

function runSelfCheck() {
  const rng = mulberry(42);
  const norm = makeNormal(rng);

  function fillRand(mat, scale = 0.6) {
    for (let i = 0; i < mat.data.length; i++) {
      mat.data[i] = (rng() * 2 - 1) * scale;
    }
  }

  // Avoid ReLU kink near 0 by keeping inputs away from zero in the tiny check net
  const X_relu = new Mat(4, 3);
  for (let i = 0; i < X_relu.data.length; i++) {
    const s = rng() < 0.5 ? -1 : 1;
    X_relu.data[i] = s * (0.25 + 0.5 * rng());
  }

  const results = [];

  // 1. Dense + Tanh + Sigmoid + BCE
  {
    const net = new Sequential([
      new Dense(3, 5, rng),
      new Tanh(),
      new Dense(5, 4, rng),
      new Sigmoid(),
    ]);
    const X = new Mat(4, 3);
    fillRand(X, 0.8);
    const Y = new Mat(4, 4);
    for (let i = 0; i < Y.data.length; i++) Y.data[i] = rng();
    const params = [
      ...net.params(),
      { w: X.data, dw: new Float64Array(X.data.length), name: "X" },
    ];
    const resClean = checkGrad(
      () => bceLoss(net.forward(X), Y).loss,
      () => {
        const out = net.forward(X);
        const { loss, dOut } = bceLoss(out, Y);
        const dX = net.backward(dOut, true);
        params[params.length - 1].dw.set(dX.data);
        return loss;
      },
      params
    );
    results.push({ test: "Dense+Tanh+Sigmoid+BCE", ...resClean });
  }

  // 2. Dense + ReLU + MSE
  {
    const net = new Sequential([
      new Dense(3, 6, rng),
      new ReLU(),
      new Dense(6, 2, rng),
    ]);
    // Nudge biases slightly so pre-activations avoid 0
    for (let i = 0; i < net.layers[0].b.data.length; i++) {
      net.layers[0].b.data[i] = (i % 2 === 0 ? 0.35 : -0.35);
    }
    const Y = new Mat(4, 2);
    fillRand(Y, 1.0);
    const dXBuf = new Float64Array(X_relu.data.length);
    const params = [...net.params(), { w: X_relu.data, dw: dXBuf, name: "X" }];
    const res = checkGrad(
      () => mseLoss(net.forward(X_relu), Y).loss,
      () => {
        const out = net.forward(X_relu);
        const { loss, dOut } = mseLoss(out, Y);
        const dX = net.backward(dOut, true);
        dXBuf.set(dX.data);
        return loss;
      },
      params
    );
    results.push({ test: "Dense+ReLU+MSE", ...res });
  }

  // 3. Dense + Softmax + CrossEntropy
  {
    const net = new Sequential([
      new Dense(4, 5, rng),
      new Tanh(),
      new Dense(5, 4, rng),
      new Softmax(),
    ]);
    const X = new Mat(3, 4);
    fillRand(X, 0.7);
    const targets = [0, 3, 1];
    const dXBuf = new Float64Array(X.data.length);
    const params = [...net.params(), { w: X.data, dw: dXBuf, name: "X" }];
    const res = checkGrad(
      () => crossEntropyLoss(net.forward(X), targets).loss,
      () => {
        const out = net.forward(X);
        const { loss, dOut } = crossEntropyLoss(out, targets);
        const dX = net.backward(dOut, true);
        dXBuf.set(dX.data);
        return loss;
      },
      params
    );
    results.push({ test: "Dense+Tanh+Softmax+CE", ...res });
  }

  // 4. Fused SoftmaxCrossEntropyLoss
  {
    const net = new Sequential([new Dense(4, 5, rng)]);
    const X = new Mat(3, 4);
    fillRand(X, 0.7);
    const targets = [2, 0, 4];
    const dXBuf = new Float64Array(X.data.length);
    const params = [...net.params(), { w: X.data, dw: dXBuf, name: "X" }];
    const res = checkGrad(
      () => softmaxCrossEntropyLoss(net.forward(X), targets).loss,
      () => {
        const out = net.forward(X);
        const { loss, dOut } = softmaxCrossEntropyLoss(out, targets);
        const dX = net.backward(dOut, true);
        dXBuf.set(dX.data);
        return loss;
      },
      params
    );
    results.push({ test: "Dense+FusedSoftmaxCE", ...res });
  }

  // 5. VAE reparameterisation + KL + BCE
  {
    const enc = new Sequential([new Dense(4, 6, rng), new Tanh()]);
    const headMu = new Dense(6, 2, rng);
    const headLv = new Dense(6, 2, rng);
    const dec = new Sequential([
      new Dense(2, 6, rng),
      new Tanh(),
      new Dense(6, 4, rng),
      new Sigmoid(),
    ]);
    const X = new Mat(3, 4);
    for (let i = 0; i < X.data.length; i++) X.data[i] = rng();
    const eps = new Mat(3, 2);
    for (let i = 0; i < eps.data.length; i++) eps.data[i] = norm();

    const params = [
      ...enc.params(),
      ...headMu.params(),
      ...headLv.params(),
      ...dec.params(),
    ];

    const res = checkGrad(
      () => {
        const h = enc.forward(X);
        const mu = headMu.forward(h);
        const lv = headLv.forward(h);
        const { z, kl } = vaeReparamForward(mu, lv, eps);
        const recon = bceLoss(dec.forward(z), X).loss;
        return recon + kl;
      },
      () => {
        const h = enc.forward(X);
        const mu = headMu.forward(h);
        const lv = headLv.forward(h);
        const { z, kl } = vaeReparamForward(mu, lv, eps);
        const out = dec.forward(z);
        const { loss: recon, dOut } = bceLoss(out, X);
        const dz = dec.backward(dOut, true);
        const { dMu, dLogVar } = vaeReparamBackward(dz, mu, lv, eps);
        const dH1 = headMu.backward(dMu, true);
        const dH2 = headLv.backward(dLogVar, true);
        const dH = new Mat(dH1.rows, dH1.cols);
        for (let i = 0; i < dH.data.length; i++) {
          dH.data[i] = dH1.data[i] + dH2.data[i];
        }
        enc.backward(dH, false);
        return recon + kl;
      },
      params
    );
    results.push({ test: "VAE(Reparam+KL+BCE)", ...res });
  }

  let ok = true;
  for (const r of results) {
    const pass = r.maxRelErr < 1e-5;
    if (!pass) ok = false;
    console.log(
      `[nn --check] ${r.test}: checked=${r.checked}, maxRelErr=${r.maxRelErr.toExponential(3)} -> ${pass ? "PASS" : "FAIL"}`
    );
    if (!pass) console.error("  worst:", r.worst);
  }
  if (!ok) process.exit(1);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href &&
  process.argv.includes("--check")
) {
  runSelfCheck();
}
