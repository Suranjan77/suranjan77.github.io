import { describe, expect, it } from "vitest";
import { alphaBar, classComponents, createDataset, denoised, epsHat, guidedScore, logDensityAt, nearestComponent, reverseStep, sample, scoreAt, snr, timeGrid } from "./diffusion";
import { sampleMixture } from "./mixture";
import { createRng } from "./rng";

const data = createDataset();

describe("diffusion kit", () => {
  it("has schedules that start at all signal and end at (almost) none", () => {
    for (const s of ["linear", "cosine"] as const) {
      expect(alphaBar(s, 0)).toBeCloseTo(1, 12);
      expect(alphaBar(s, 1)).toBeLessThan(1e-3);
      let prev = 1;
      for (let k = 1; k <= 50; k++) {
        const a = alphaBar(s, k / 50);
        expect(a).toBeLessThanOrEqual(prev);
        prev = a;
      }
      expect(snr(s, 0.5)).toBeCloseTo(alphaBar(s, 0.5) / (1 - alphaBar(s, 0.5)), 12);
    }
    // The cosine schedule keeps more signal in the middle.
    expect(alphaBar("cosine", 0.4)).toBeGreaterThan(alphaBar("linear", 0.4));
  });

  it("builds three labelled shapes", () => {
    expect(data.classNames).toEqual(["ring", "arc", "cluster"]);
    expect(classComponents(data, 0)).toHaveLength(12);
    expect(classComponents(data, 1)).toHaveLength(10);
    expect(classComponents(data, 2)).toHaveLength(4);
    const total = data.mixture.components.reduce((a, c) => a + c.weight, 0);
    expect(total).toBeCloseTo(1, 12);
  });

  it("has a score equal to the gradient of the noisy log density", () => {
    const h = 1e-5;
    for (const t of [0.05, 0.3, 0.8]) {
      const [x, y] = [0.2, -0.4];
      const s = scoreAt(data.mixture, "linear", t, x, y);
      const gx = (logDensityAt(data.mixture, "linear", t, x + h, y) - logDensityAt(data.mixture, "linear", t, x - h, y)) / (2 * h);
      const gy = (logDensityAt(data.mixture, "linear", t, x, y + h) - logDensityAt(data.mixture, "linear", t, x, y - h)) / (2 * h);
      expect(s[0]).toBeCloseTo(gx, 4);
      expect(s[1]).toBeCloseTo(gy, 4);
    }
  });

  it("predicts the noise exactly when there is only one data point", async () => {
    const { createMixture } = await import("./mixture");
    const point = createMixture([{ x: 0.7, y: -0.3, s: 0, weight: 1 }]);
    const t = 0.4;
    const a = alphaBar("cosine", t);
    const eps: [number, number] = [0.5, -1.2];
    const xt: [number, number] = [Math.sqrt(a) * 0.7 + Math.sqrt(1 - a) * eps[0], Math.sqrt(a) * -0.3 + Math.sqrt(1 - a) * eps[1]];
    const s = scoreAt(point, "cosine", t, ...xt);
    const e = epsHat(s, "cosine", t);
    expect(e[0]).toBeCloseTo(eps[0], 9);
    expect(e[1]).toBeCloseTo(eps[1], 9);
    const x0 = denoised(...xt, s, "cosine", t);
    expect(x0[0]).toBeCloseTo(0.7, 9);
    expect(x0[1]).toBeCloseTo(-0.3, 9);
  });

  it("lands DDIM and DDPM samples on the data", () => {
    const rng = createRng(5);
    const starts = Array.from({ length: 300 }, () => [rng.gaussian(), rng.gaussian()] as [number, number]);
    for (const sampler of ["ddim", "ddpm"] as const) {
      const out = sample(data.mixture, starts, { schedule: "cosine", steps: 100, sampler, rng: createRng(9) });
      const near = out.filter(([x, y]) => nearestComponent(data.mixture, x, y).distance < 0.25).length;
      expect(near / out.length).toBeGreaterThan(0.9);
    }
  });

  it("blurs towards the mean with a single deterministic step", () => {
    const rng = createRng(2);
    const starts = Array.from({ length: 200 }, () => [rng.gaussian(), rng.gaussian()] as [number, number]);
    const one = sample(data.mixture, starts, { schedule: "linear", steps: 1, sampler: "ddim" });
    const spread = Math.max(...one.map(([x, y]) => Math.hypot(x, y)));
    expect(spread).toBeLessThan(0.6);
  });

  it("matches the ideal reverse step to the forward marginal (DDIM is exact for a point mass)", async () => {
    const { createMixture } = await import("./mixture");
    const point = createMixture([{ x: 1, y: 1, s: 0, weight: 1 }]);
    const pos: [number, number] = [0.3, -0.8];
    const grid = timeGrid(10);
    for (let i = 0; i < 10; i++) {
      const s = scoreAt(point, "linear", grid[i], ...pos);
      reverseStep(pos, epsHat(s, "linear", grid[i]), "linear", grid[i], grid[i + 1], "ddim");
    }
    expect(pos[0]).toBeCloseTo(1, 6);
    expect(pos[1]).toBeCloseTo(1, 6);
  });

  it("concentrates guided samples on the chosen class", () => {
    const only = classComponents(data, 2);
    const rng = createRng(4);
    const starts = Array.from({ length: 200 }, () => [rng.gaussian(), rng.gaussian()] as [number, number]);
    const hits = (w: number) =>
      sample(data.mixture, starts, { schedule: "cosine", steps: 60, sampler: "ddim", only, guidance: w }).filter(([x, y]) => data.classOf[nearestComponent(data.mixture, x, y).index] === 2).length;
    expect(hits(0)).toBeGreaterThan(190);
    expect(hits(3)).toBeGreaterThanOrEqual(hits(0) - 2);
    // w = 0 is just the conditional score.
    const a = guidedScore(data.mixture, "cosine", 0.5, 0.1, 0.2, only, 0);
    const b = scoreAt(data.mixture, "cosine", 0.5, 0.1, 0.2, [0, 0], only);
    expect(a[0]).toBeCloseTo(b[0], 12);
  });

  it("samples data that sit where the density is high", () => {
    const rng = createRng(1);
    const pts = Array.from({ length: 200 }, () => sampleMixture(data.mixture, rng));
    const mean = pts.reduce((acc, [x, y]) => acc + logDensityAt(data.mixture, "linear", 0, x, y), 0) / pts.length;
    expect(mean).toBeGreaterThan(logDensityAt(data.mixture, "linear", 0, 2.5, -2.5) + 5);
  });
});
