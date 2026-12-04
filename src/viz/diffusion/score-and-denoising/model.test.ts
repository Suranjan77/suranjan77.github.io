import { describe, expect, it } from "vitest";
import { arrowGrid, classPosterior, data, idealLoss, noisyExample, probe, responsibilities } from "./model";

describe("score and denoising", () => {
  it("points the score towards the nearest shape at low noise", () => {
    const c = data.mixture.components[0];
    const arrows = arrowGrid(data.mixture, "cosine", 0.05, 21);
    const near = arrows.filter((a) => Math.hypot(a.x - c.x, a.y - c.y) < 0.35);
    expect(near.length).toBeGreaterThan(0);
    for (const a of arrowGrid(data.mixture, "cosine", 0.02, 41).filter((g) => Math.hypot(g.x - c.x, g.y - c.y) < 0.12 && Math.hypot(g.x - c.x, g.y - c.y) > 0.03)) {
      expect(a.sx * (c.x - a.x) + a.sy * (c.y - a.y)).toBeGreaterThan(0);
    }
  });

  it("smooths into a pull towards the origin at high noise", () => {
    for (const a of arrowGrid(data.mixture, "linear", 1, 9)) {
      // At t = 1 the noisy distribution is N(0, I): score = −x.
      expect(a.sx).toBeCloseTo(-a.x, 1);
      expect(a.sy).toBeCloseTo(-a.y, 1);
    }
  });

  it("has responsibilities and class posteriors that sum to one", () => {
    const r = responsibilities(data.mixture, "cosine", 0.4, 0.3, 0.2);
    expect(r.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const c = classPosterior("cosine", 0.02, -0.95 + 0.62, 0.55);
    expect(c.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(c[0]).toBeGreaterThan(0.99);
  });

  it("denoises to the point itself at t → 0 and to the data mean at t = 1", () => {
    const close = probe("cosine", 0, 0.4, -0.2);
    expect(close.x0[0]).toBeCloseTo(0.4, 0);
    const far = probe("linear", 1, 0.4, -0.2);
    const mean = data.mixture.components.reduce((acc, c) => [acc[0] + c.weight * c.x, acc[1] + c.weight * c.y], [0, 0]);
    expect(far.x0[0]).toBeCloseTo(mean[0], 1);
    expect(far.x0[1]).toBeCloseTo(mean[1], 1);
  });

  it("predicts noise better than guessing zero, but not perfectly", () => {
    for (const t of [0.2, 0.5, 0.8]) {
      const loss = idealLoss("cosine", t, 400, 1);
      expect(loss).toBeLessThan(2);
      expect(loss).toBeGreaterThan(0);
    }
  });

  it("mixes a noisy example by the schedule", () => {
    const ex = noisyExample("linear", 0, 3);
    expect(ex.xt[0]).toBeCloseTo(ex.x0[0], 12);
  });
});
