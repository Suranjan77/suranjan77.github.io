import { describe, expect, it } from "vitest";
import { histogram, layerNorm, loss, makeSetup, simulate, variantIds, variants } from "./model";

describe("signal propagation with depth", () => {
  const setup = makeSetup(7);

  it("normalises each row to mean 0 and variance 1", () => {
    const { n } = layerNorm(setup.inputs, setup.width);
    for (let b = 0; b < 3; b++) {
      const row = n.slice(b * setup.width, (b + 1) * setup.width);
      const mean = row.reduce((a, v) => a + v, 0) / row.length;
      const v = row.reduce((a, x) => a + (x - mean) ** 2, 0) / row.length;
      expect(mean).toBeCloseTo(0, 12);
      expect(v).toBeCloseTo(1, 3);
    }
  });

  it("backpropagates exactly through every variant (finite differences)", () => {
    const small = makeSetup(3, 4, 6, 2);
    for (const id of variantIds) {
      for (const act of ["tanh", "relu"] as const) {
        const { inputGrad } = simulate(small, 4, 1.3, act, variants[id]);
        const h = 1e-6;
        for (const k of [0, 5, 7]) {
          const plus = Float64Array.from(small.inputs);
          const minus = Float64Array.from(small.inputs);
          plus[k] += h;
          minus[k] -= h;
          const numeric = (loss(small, 4, 1.3, act, variants[id], plus) - loss(small, 4, 1.3, act, variants[id], minus)) / (2 * h);
          expect(inputGrad[k], `${id}/${act}/${k}`).toBeCloseTo(numeric, 5);
        }
      }
    }
  });

  it("fades through a plain ReLU stack at gain 1, explodes at gain 2, and roughly holds at He's √2", () => {
    const ratio = (gain: number) => {
      const f = simulate(setup, 50, gain, "relu", variants.plain).forward;
      return f[50] / f[0];
    };
    expect(ratio(1)).toBeLessThan(1e-6);
    expect(ratio(2)).toBeGreaterThan(1e4);
    // At width 32 finite-width wobble remains, but within about an order of magnitude.
    expect(ratio(Math.SQRT2)).toBeGreaterThan(1e-2);
    expect(ratio(Math.SQRT2)).toBeLessThan(10);
  });

  it("fixes the forward pass with LayerNorm alone, but not the backward pass", () => {
    const r = simulate(setup, 50, 1.5, "tanh", variants.norm);
    expect(r.forward[50] / r.forward[0]).toBeGreaterThan(0.3);
    expect(r.backward[0] / r.backward[50]).toBeGreaterThan(100);
  });

  it("lets a ReLU residual stream grow without bound when nothing normalises it", () => {
    const f = simulate(setup, 50, 1, "relu", variants.residual).forward;
    expect(f[50] / f[0]).toBeGreaterThan(1e4);
  });

  it("keeps the forward signal at unit size with LayerNorm in front of every block", () => {
    const f = simulate(setup, 60, 0.6, "tanh", variants.norm).forward;
    // The block's own output is small (tanh of a unit-size input with a small gain), but never collapses to zero.
    expect(f[60]).toBeGreaterThan(0.2);
  });

  it("keeps gradients alive through 100 layers with residual connections", () => {
    const plain = simulate(setup, 100, 0.8, "tanh", variants.plain).backward;
    const both = simulate(setup, 100, 0.8, "tanh", variants.both).backward;
    expect(plain[0] / plain[100]).toBeLessThan(1e-3);
    expect(both[0] / both[100]).toBeGreaterThan(0.5);
    expect(both[0] / both[100]).toBeLessThan(100);
    const relu = simulate(setup, 100, Math.SQRT2, "relu", variants.both);
    expect(relu.backward[0] / relu.backward[100]).toBeLessThan(100);
    expect(relu.forward[100] / relu.forward[0]).toBeLessThan(100);
  });

  it("counts a histogram, clamping the tails", () => {
    expect(histogram([-5, -0.5, 0.2, 0.4, 9], -1, 1, 4)).toEqual([1, 1, 2, 1]);
  });
});
