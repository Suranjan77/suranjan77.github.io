import { describe, expect, it } from "vitest";
import { Value } from "@/viz/kit/math/autodiff";
import { accuracy, backward, batchGradient, batchLoss, forward, INITIAL, train, update, XOR, type Params } from "./model";

describe("backpropagation through a 2-2-1 network", () => {
  it("computes the forward pass by hand", () => {
    const f = forward(INITIAL, [1, 0], 1);
    expect(f.z[0]).toBeCloseTo(0.6 + 0.1, 12);
    expect(f.h[1]).toBeCloseTo(Math.tanh(-0.5 - 0.1), 12);
    expect(f.p).toBeCloseTo(1 / (1 + Math.exp(-f.s)), 12);
    expect(f.loss).toBeCloseTo(-Math.log(f.p), 12);
  });

  it("matches finite differences for every parameter", () => {
    const h = 1e-6;
    for (const { x, y } of XOR) {
      const g = backward(INITIAL, forward(INITIAL, x, y), y).grads;
      for (let i = 0; i < 9; i++) {
        const bump = (d: number) => INITIAL.map((p, j) => (j === i ? p + d : p)) as unknown as Params;
        const numeric = (forward(bump(h), x, y).loss - forward(bump(-h), x, y).loss) / (2 * h);
        expect(g[i]).toBeCloseTo(numeric, 7);
      }
    }
  });

  it("agrees with the atlas's reverse-mode autodiff", () => {
    const [x, y] = [[0, 1] as const, 1 as const];
    const ps = INITIAL.map((v) => new Value(v));
    const [w11, w12, w21, w22, b1, b2, v1, v2, c] = ps;
    const h1 = w11.mul(x[0]).add(w12.mul(x[1])).add(b1).tanh();
    const h2 = w21.mul(x[0]).add(w22.mul(x[1])).add(b2).tanh();
    const p = v1.mul(h1).add(v2.mul(h2)).add(c).sigmoid();
    // The kit has no log, so backpropagate to p and apply the last link by hand: ∂(−ln p)/∂θ = −(1/p)·∂p/∂θ.
    p.backward();
    const g = backward(INITIAL, forward(INITIAL, x, y), y).grads;
    ps.forEach((param, i) => expect(g[i]).toBeCloseTo((-1 / p.data) * param.grad, 10));
  });

  it("sends blame back layer by layer", () => {
    const f = forward(INITIAL, [1, 1], 0);
    const b = backward(INITIAL, f, 0);
    expect(b.dS).toBeCloseTo(f.p, 12);
    expect(b.dH[0]).toBeCloseTo(b.dS * INITIAL[6], 12);
    expect(b.dZ[1]).toBeCloseTo(b.dH[1] * (1 - f.h[1] ** 2), 12);
    // An input of zero gets no blame on its outgoing weights.
    expect(backward(INITIAL, forward(INITIAL, [0, 1], 1), 1).grads[0]).toBeCloseTo(0, 15);
  });

  it("lowers the loss with one small step", () => {
    const g = batchGradient(INITIAL);
    expect(batchLoss(update(INITIAL, g, 0.1))).toBeLessThan(batchLoss(INITIAL));
  });

  it("learns XOR from its starting point", () => {
    expect(accuracy(INITIAL)).toBeLessThan(1);
    const trained = train(INITIAL, 2000);
    expect(accuracy(trained)).toBe(1);
    expect(batchLoss(trained)).toBeLessThan(0.05);
  });
});
