import { describe, expect, it } from "vitest";
import { createMixture, logDensity, probabilityFlowStep, sampleMixture, score, sigmaSchedule } from "./mixture";
import { createRng, hashSeed } from "./rng";
import { invertMonotone, logSumExp, mean, normalCdf, normalPdf, softmax, variance } from "./stats";
import { angleBetween, cosine, dot, project } from "./vec";

describe("rng", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });

  it("gives different sequences for different seeds", () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });

  it("draws uniforms in [0, 1) with mean near 1/2", () => {
    const rng = createRng(7);
    const draws = Array.from({ length: 20000 }, () => rng.next());
    expect(Math.min(...draws)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...draws)).toBeLessThan(1);
    expect(mean(draws)).toBeCloseTo(0.5, 2);
  });

  it("draws standard normals with mean 0 and variance 1", () => {
    const rng = createRng(11);
    const draws = Array.from({ length: 40000 }, () => rng.gaussian());
    expect(mean(draws)).toBeCloseTo(0, 1);
    expect(variance(draws)).toBeCloseTo(1, 1);
  });

  it("hashes strings to stable 32-bit seeds", () => {
    expect(hashSeed("atlas")).toBe(hashSeed("atlas"));
    expect(hashSeed("atlas")).not.toBe(hashSeed("atlaS"));
  });
});

describe("stats", () => {
  it("has a normal CDF that matches known values", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 4);
    expect(normalCdf(-1)).toBeCloseTo(0.158655, 4);
  });

  it("has a normal pdf that integrates to one", () => {
    let area = 0;
    for (let x = -8; x < 8; x += 0.001) area += normalPdf(x, 0.3, 1.4) * 0.001;
    expect(area).toBeCloseTo(1, 3);
  });

  it("computes softmax that sums to one, even for huge logits", () => {
    const p = softmax([1000, 1001, 1002]);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(p[2]).toBeGreaterThan(p[1]);
    expect(Number.isFinite(logSumExp([1e4, 1e4]))).toBe(true);
  });

  it("sharpens softmax as temperature falls", () => {
    const hot = softmax([1, 2, 3], 5);
    const cold = softmax([1, 2, 3], 0.2);
    expect(cold[2]).toBeGreaterThan(hot[2]);
  });

  it("inverts a monotone function by bisection", () => {
    expect(invertMonotone((x) => normalCdf(x), 0.975, -10, 10)).toBeCloseTo(1.959964, 4);
  });
});

describe("vec", () => {
  it("projects onto a line", () => {
    expect(project([3, 4], [1, 0])).toEqual([3, 0]);
    const p = project([1, 2], [2, 1]);
    // The residual is perpendicular to the line.
    expect(dot([1 - p[0], 2 - p[1]], [2, 1])).toBeCloseTo(0, 12);
  });

  it("measures cosine and signed angles", () => {
    expect(cosine([1, 0], [0, 3])).toBeCloseTo(0, 12);
    expect(cosine([2, 2], [5, 5])).toBeCloseTo(1, 12);
    expect(angleBetween([1, 0], [0, 1])).toBeCloseTo(Math.PI / 2, 12);
  });
});

describe("mixture", () => {
  const mixture = createMixture([
    { x: -1, y: 0, s: 0.3, weight: 2 },
    { x: 1.2, y: 0.5, s: 0.5, weight: 1 },
  ]);

  it("normalises weights", () => {
    expect(mixture.components.reduce((a, c) => a + c.weight, 0)).toBeCloseTo(1, 12);
  });

  it("returns the exact score: the gradient of the log density", () => {
    const h = 1e-5;
    for (const sigma of [0, 0.2, 1]) {
      for (const [x, y] of [[0, 0], [-0.7, 0.4], [2, -1]] as const) {
        const [gx, gy] = score(mixture, x, y, sigma);
        const fx = (logDensity(mixture, x + h, y, sigma) - logDensity(mixture, x - h, y, sigma)) / (2 * h);
        const fy = (logDensity(mixture, x, y + h, sigma) - logDensity(mixture, x, y - h, sigma)) / (2 * h);
        expect(gx).toBeCloseTo(fx, 4);
        expect(gy).toBeCloseTo(fy, 4);
      }
    }
  });

  it("carries noise back to the data with the probability-flow ODE", () => {
    const rng = createRng(3);
    const sigmas = sigmaSchedule(6, 0.02, 120);
    let near = 0;
    const n = 300;
    for (let i = 0; i < n; i++) {
      const point: [number, number] = [rng.gaussian() * sigmas[0], rng.gaussian() * sigmas[0]];
      for (let s = 0; s < sigmas.length - 1; s++) probabilityFlowStep(mixture, point, sigmas[s], sigmas[s + 1]);
      const d = Math.min(Math.hypot(point[0] + 1, point[1]), Math.hypot(point[0] - 1.2, point[1] - 0.5));
      if (d < 1.2) near++;
    }
    expect(near / n).toBeGreaterThan(0.95);
  });

  it("samples near the components", () => {
    const rng = createRng(5);
    const samples = Array.from({ length: 4000 }, () => sampleMixture(mixture, rng));
    const left = samples.filter(([x]) => x < 0.1).length / samples.length;
    expect(left).toBeGreaterThan(0.6);
    expect(left).toBeLessThan(0.73);
  });
});

describe("scaled mixture score", () => {
  it("matches the finite-difference gradient of its log density", async () => {
    const { createMixture, scaledLogDensity, scaledScore } = await import("./mixture");
    const m = createMixture([
      { x: -1, y: 0.5, s: 0.3, weight: 2 },
      { x: 1.2, y: -0.4, s: 0.2, weight: 1 },
      { x: 0.1, y: 1.3, s: 0.5, weight: 1 },
    ]);
    const h = 1e-5;
    for (const [a, b2] of [[1, 0.04], [0.7, 0.51], [0.2, 0.96]]) {
      for (const only of [undefined, [0, 2]]) {
        const [x, y] = [0.3, -0.2];
        const s = scaledScore(m, x, y, a, b2, [0, 0], only);
        expect(s[0]).toBeCloseTo((scaledLogDensity(m, x + h, y, a, b2, only) - scaledLogDensity(m, x - h, y, a, b2, only)) / (2 * h), 5);
        expect(s[1]).toBeCloseTo((scaledLogDensity(m, x, y + h, a, b2, only) - scaledLogDensity(m, x, y - h, a, b2, only)) / (2 * h), 5);
      }
    }
  });

  it("agrees with the variance-exploding score when a = 1", async () => {
    const { createMixture, scaledScore, score } = await import("./mixture");
    const m = createMixture([
      { x: -1, y: 0, s: 0.3, weight: 1 },
      { x: 1, y: 0.5, s: 0.4, weight: 1 },
    ]);
    const a = scaledScore(m, 0.2, 0.1, 1, 0.25);
    const b = score(m, 0.2, 0.1, 0.5);
    expect(a[0]).toBeCloseTo(b[0], 12);
    expect(a[1]).toBeCloseTo(b[1], 12);
  });
});
