/**
 * Memory and gradients through time, with one-unit recurrent cells so every
 * number can be drawn. The input is a single pulse at step 0; afterwards the
 * cell only has its own state to remember it by.
 */

export type Activation = "tanh" | "linear";

/** x₀ = 1, then zeros. */
export const pulse = (T: number): number[] => Array.from({ length: T + 1 }, (_, t) => (t === 0 ? 1 : 0));

/** Vanilla RNN: hₜ = φ(w·hₜ₋₁ + u·xₜ), h₋₁ = 0. Returns h₀ … h_T. */
export function rnnStates(w: number, u: number, xs: readonly number[], act: Activation): number[] {
  const phi = act === "tanh" ? Math.tanh : (z: number) => z;
  const hs: number[] = [];
  let h = 0;
  for (const x of xs) {
    h = phi(w * h + u * x);
    hs.push(h);
  }
  return hs;
}

/**
 * ∂h_T/∂hₜ for t = 0 … T: the chain rule multiplies one factor per step,
 * w·φ′(zₖ) = w·(1 − hₖ²) for tanh, or w for a linear unit.
 */
export function rnnGradients(w: number, hs: readonly number[], act: Activation): number[] {
  const T = hs.length - 1;
  const g = new Array<number>(T + 1);
  g[T] = 1;
  for (let t = T - 1; t >= 0; t--) {
    const local = act === "tanh" ? w * (1 - hs[t + 1] ** 2) : w;
    g[t] = g[t + 1] * local;
  }
  return g;
}

/**
 * A one-unit LSTM cell with constant gates (forget f, input i, output o):
 * cₜ = f·cₜ₋₁ + i·tanh(u·xₜ), hₜ = o·tanh(cₜ). Real gates are computed from
 * the input and state at each step; fixing them isolates what they do.
 */
export function lstmStates(f: number, i: number, u: number, xs: readonly number[], o = 1): { c: number[]; h: number[] } {
  const c: number[] = [];
  const h: number[] = [];
  let cell = 0;
  for (const x of xs) {
    cell = f * cell + i * Math.tanh(u * x);
    c.push(cell);
    h.push(o * Math.tanh(cell));
  }
  return { c, h };
}

/** ∂c_T/∂cₜ along the cell path: one factor of f per step, no squashing in between. */
export const lstmGradients = (f: number, T: number) => Array.from({ length: T + 1 }, (_, t) => Math.pow(f, T - t));

/** Steps until a quantity that shrinks by `factor` per step falls below 1 % (Infinity if it never does). */
export function stepsToFade(factor: number): number {
  const a = Math.abs(factor);
  return a >= 1 ? Infinity : a === 0 ? 1 : Math.ceil(Math.log(0.01) / Math.log(a));
}
