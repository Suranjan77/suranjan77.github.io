import { describe, expect, it } from "vitest";
import { lstmGradients, lstmStates, pulse, rnnGradients, rnnStates, stepsToFade } from "./model";

describe("gradients through time", () => {
  const T = 24;
  const xs = pulse(T);

  it("feeds a single pulse", () => {
    expect(xs).toHaveLength(T + 1);
    expect(xs.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it("multiplies w once per step for a linear RNN: vanish below 1, explode above", () => {
    const small = rnnGradients(0.8, rnnStates(0.8, 1, xs, "linear"), "linear");
    const big = rnnGradients(1.3, rnnStates(1.3, 1, xs, "linear"), "linear");
    expect(small[0]).toBeCloseTo(0.8 ** T, 12);
    expect(big[0]).toBeCloseTo(1.3 ** T, 6);
    expect(big[0]).toBeGreaterThan(500);
    expect(small[0]).toBeLessThan(0.01);
  });

  it("matches a finite difference through the whole unrolled tanh RNN", () => {
    const w = 1.1;
    // Run from step 1 onwards with h₀ given, so ∂h_T/∂h₀ can be checked numerically.
    const from = (h0: number) => {
      let h = h0;
      for (let t = 1; t <= T; t++) h = Math.tanh(w * h + xs[t]);
      return h;
    };
    const hs = rnnStates(w, 1, xs, "tanh");
    const g = rnnGradients(w, hs, "tanh");
    const eps = 1e-6;
    expect(g[0]).toBeCloseTo((from(hs[0] + eps) - from(hs[0] - eps)) / (2 * eps), 8);
  });

  it("vanishes through tanh even when w is above 1, once the unit saturates", () => {
    const hs = rnnStates(3, 1, xs, "tanh");
    const g = rnnGradients(3, hs, "tanh");
    expect(Math.abs(hs[T])).toBeGreaterThan(0.9);
    expect(Math.abs(g[0])).toBeLessThan(1e-6);
  });

  it("keeps the LSTM cell path at fᵀ⁻ᵗ, with no squashing", () => {
    const g = lstmGradients(0.97, T);
    expect(g[T]).toBe(1);
    expect(g[0]).toBeCloseTo(0.97 ** T, 12);
    expect(g[0]).toBeGreaterThan(0.4);
    // The state remembers the pulse in the same proportion.
    const { c } = lstmStates(0.97, 1, 1, xs);
    expect(c[T] / c[0]).toBeCloseTo(0.97 ** T, 12);
  });

  it("matches a finite difference for the LSTM cell", () => {
    const f = 0.8;
    const run = (c0: number) => {
      let c = c0;
      for (let t = 1; t <= T; t++) c = f * c + 0.6 * Math.tanh(xs[t]);
      return c;
    };
    const eps = 1e-6;
    expect(lstmGradients(f, T)[0]).toBeCloseTo((run(0.5 + eps) - run(0.5 - eps)) / (2 * eps), 10);
  });

  it("erases memory when the forget gate closes", () => {
    const { c, h } = lstmStates(0, 1, 1, xs);
    expect(c[1]).toBe(0);
    expect(h[T]).toBe(0);
  });

  it("counts the steps until a signal fades below 1 %", () => {
    expect(stepsToFade(0.5)).toBe(7);
    expect(stepsToFade(1)).toBe(Infinity);
    expect(stepsToFade(0.97)).toBe(152);
  });
});
