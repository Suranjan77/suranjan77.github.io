/**
 * A 2-2-1 network for XOR: two inputs, two tanh hidden units, one sigmoid
 * output, trained on binary cross-entropy. Everything is written out by hand
 * so each forward value and each backward derivative can be drawn.
 */

/** [w11, w12, w21, w22, b1, b2, v1, v2, c]: wᵢⱼ is input j → hidden i, vᵢ is hidden i → output. */
export type Params = readonly [number, number, number, number, number, number, number, number, number];

export const PARAM_NAMES = ["w₁₁", "w₁₂", "w₂₁", "w₂₂", "b₁", "b₂", "v₁", "v₂", "c"] as const;

export const XOR: readonly { x: readonly [number, number]; y: 0 | 1 }[] = [
  { x: [0, 0], y: 0 },
  { x: [0, 1], y: 1 },
  { x: [1, 0], y: 1 },
  { x: [1, 1], y: 0 },
];

/** A small, asymmetric start that training can carry to a solution. */
export const INITIAL: Params = [0.6, -0.4, -0.5, 0.7, 0.1, -0.1, 0.4, -0.3, 0.05];

export interface Forward {
  x: readonly [number, number];
  /** Hidden pre-activations and activations. */
  z: [number, number];
  h: [number, number];
  /** Output pre-activation and probability. */
  s: number;
  p: number;
  loss: number;
}

const sigmoid = (t: number) => (t >= 0 ? 1 / (1 + Math.exp(-t)) : Math.exp(t) / (1 + Math.exp(t)));
/** ln(1 + eᵗ), stable. */
const softplus = (t: number) => (t > 0 ? t + Math.log1p(Math.exp(-t)) : Math.log1p(Math.exp(t)));

export function forward(params: Params, x: readonly [number, number], y: 0 | 1): Forward {
  const [w11, w12, w21, w22, b1, b2, v1, v2, c] = params;
  const z: [number, number] = [w11 * x[0] + w12 * x[1] + b1, w21 * x[0] + w22 * x[1] + b2];
  const h: [number, number] = [Math.tanh(z[0]), Math.tanh(z[1])];
  const s = v1 * h[0] + v2 * h[1] + c;
  // Cross-entropy from the logit: −ln σ(s) or −ln(1 − σ(s)).
  const loss = y === 1 ? softplus(-s) : softplus(s);
  return { x, z, h, s, p: sigmoid(s), loss };
}

export interface Backward {
  /** ∂L/∂s, ∂L/∂hᵢ and ∂L/∂zᵢ: the blame arriving at each node. */
  dS: number;
  dH: [number, number];
  dZ: [number, number];
  /** ∂L/∂(each parameter), in Params order. */
  grads: number[];
}

/** The chain rule, one layer at a time from the loss back to the inputs. */
export function backward(params: Params, f: Forward, y: 0 | 1): Backward {
  const [, , , , , , v1, v2] = params;
  const dS = f.p - y; // d/ds of the cross-entropy of σ(s)
  const dH: [number, number] = [dS * v1, dS * v2];
  const dZ: [number, number] = [dH[0] * (1 - f.h[0] ** 2), dH[1] * (1 - f.h[1] ** 2)];
  const grads = [dZ[0] * f.x[0], dZ[0] * f.x[1], dZ[1] * f.x[0], dZ[1] * f.x[1], dZ[0], dZ[1], dS * f.h[0], dS * f.h[1], dS];
  return { dS, dH, dZ, grads };
}

/** Mean loss over the four XOR cases. */
export const batchLoss = (params: Params) => XOR.reduce((a, { x, y }) => a + forward(params, x, y).loss, 0) / XOR.length;

/** Mean gradient over the four XOR cases. */
export function batchGradient(params: Params): number[] {
  const g = new Array<number>(9).fill(0);
  for (const { x, y } of XOR) {
    const b = backward(params, forward(params, x, y), y);
    for (let i = 0; i < 9; i++) g[i] += b.grads[i] / XOR.length;
  }
  return g;
}

export const update = (params: Params, grads: readonly number[], rate: number): Params => params.map((p, i) => p - rate * grads[i]) as unknown as Params;

/** `epochs` full-batch gradient-descent steps. */
export function train(params: Params, epochs: number, rate = 1): Params {
  let p = params;
  for (let e = 0; e < epochs; e++) p = update(p, batchGradient(p), rate);
  return p;
}

export const accuracy = (params: Params) => XOR.filter(({ x, y }) => (forward(params, x, y).p >= 0.5 ? 1 : 0) === y).length / XOR.length;
