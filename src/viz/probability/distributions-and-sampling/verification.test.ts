/**
 * Independent check of every number the "Distributions and sampling" page shows or claims.
 * Expected values come from the closed forms derived in
 * docs/verification/distributions-and-sampling.md, typed in here by hand, never from the code under test.
 */
import { describe, expect, it } from "vitest";
import { probabilityLessons } from "@/content/curriculum/lessons/probability";
import { batchBins, sampleLaws } from "./experiment";

const [triangular, uniform, gap] = sampleLaws;
const lesson = probabilityLessons.find((l) => l.slug === "distributions-and-sampling")!;

describe("closed forms", () => {
  it("triangular: p(x) = 2x, F(x) = x², F⁻¹(u) = √u", () => {
    for (const x of [0, 0.1, 0.5, 0.9, 1]) {
      expect(triangular.density(x)).toBeCloseTo(2 * x, 12);
      expect(triangular.cdf(x)).toBeCloseTo(x * x, 12);
    }
    // Total mass by midpoint rule on 10⁵ slices: ∫₀¹ 2x dx = 1.
    const n = 100_000;
    let area = 0;
    for (let i = 0; i < n; i++) area += triangular.density((i + 0.5) / n) / n;
    expect(area).toBeCloseTo(1, 9);
    // Round trip F(F⁻¹(u)) = u.
    for (const u of [0.01, 0.25, 0.5, 0.75, 0.99]) expect(triangular.cdf(triangular.inverse(u))).toBeCloseTo(u, 12);
  });

  it("two intervals: F(x) = x/2, then flat at ½ on [1, 2], then ½ + (x − 2)/2", () => {
    expect(gap.cdf(0.6)).toBeCloseTo(0.3, 12);
    expect(gap.cdf(1)).toBe(0.5);
    expect(gap.cdf(1.5)).toBe(0.5);
    expect(gap.cdf(2)).toBe(0.5);
    expect(gap.cdf(2.4)).toBeCloseTo(0.7, 12);
    expect(gap.cdf(3)).toBe(1);
    // Generalised inverse inf{x : F(x) ≥ u}, checked against a brute-force scan on a 10⁻⁶ grid.
    for (const u of [0.1, 0.5, 0.501, 0.9]) {
      let x = 0;
      while (gap.cdf(x) < u - 1e-12) x += 1e-6;
      expect(gap.inverse(u)).toBeCloseTo(x, 5);
    }
  });
});

describe("numbers the lesson states", () => {
  it("step 2: u = 0.25 on the triangular law lands at x = 0.5", () => {
    expect(triangular.inverse(0.25)).toBe(0.5);
    expect(lesson.steps[1].observe).toContain("x = 0.5");
  });

  it("step 3: upper quarter is 1 − √3/2 ≈ 0.134 wide, lower quarter 0.5 wide", () => {
    const upper = 1 - triangular.inverse(0.75);
    expect(upper).toBeCloseTo(1 - Math.sqrt(3) / 2, 12);
    expect(upper.toFixed(3)).toBe("0.134");
    expect(triangular.inverse(0.25) - triangular.inverse(0)).toBe(0.5);
    // Both carry exactly a quarter of the mass.
    expect(triangular.cdf(1) - triangular.cdf(Math.sqrt(3) / 2)).toBeCloseTo(0.25, 12);
    expect(triangular.cdf(0.5) - triangular.cdf(0)).toBeCloseTo(0.25, 12);
    expect(lesson.steps[2].observe).toContain("0.134");
  });

  it("step 4: u 0.5 → 0.501 jumps the landing from 1 to 2.002, and the gap carries no mass", () => {
    expect(gap.inverse(0.5)).toBe(1);
    expect(gap.inverse(0.501)).toBeCloseTo(2.002, 12);
    expect(gap.cdf(2) - gap.cdf(1)).toBe(0);
  });

  it("step 6: under the uniform law the x width equals the probability width", () => {
    for (const [a, b] of [[0, 0.25], [0.3, 0.55], [0.75, 1]]) {
      expect(uniform.inverse(b) - uniform.inverse(a)).toBeCloseTo(b - a, 12);
      expect(uniform.density((a + b) / 2)).toBe(1);
    }
  });

  it("default reading: u = 0.75 → x = 0.866; band [0, 0.25] → [0, 0.5]", () => {
    expect(Number(triangular.inverse(0.75).toFixed(4))).toBe(0.866);
    expect(triangular.inverse(0)).toBe(0);
    expect(triangular.inverse(0.25)).toBe(0.5);
  });

  it("a band crossing the gap still carries its u width: [0.4, 0.65] → [0.8, 2.3], mass 0.1 + 0.15", () => {
    const lo = gap.inverse(0.4);
    const hi = gap.inverse(0.65);
    expect(lo).toBeCloseTo(0.8, 12);
    expect(hi).toBeCloseTo(2.3, 12);
    expect((1 - lo) / 2 + (hi - 2) / 2).toBeCloseTo(0.25, 12);
  });
});

describe("the histogram estimates density", () => {
  // Exact expected bin height = (F(b) − F(a)) / w. For the triangle that is (b² − a²)/w = a + b, i.e. p at the bin midpoint.
  const expected = (law: (typeof sampleLaws)[number], k: number, w: number) => (law.cdf((k + 1) * w) - law.cdf(k * w)) / w;

  it("heights times width sum to one", () => {
    for (const law of sampleLaws) {
      const { bins, width } = batchBins(law, 512);
      const total = bins.reduce((s, c) => s + (c / 512 / width) * width, 0);
      expect(total).toBeCloseTo(1, 12);
    }
  });

  it("with 400,000 draws every bin is within 4.5 standard errors of its exact height", () => {
    const N = 400_000;
    for (const law of sampleLaws) {
      const { bins, width } = batchBins(law, N, 99);
      bins.forEach((c, k) => {
        const mean = expected(law, k, width);
        const pk = mean * width;
        const se = Math.sqrt((pk * (1 - pk)) / N) / width;
        const height = c / N / width;
        if (pk === 0) expect(c).toBe(0);
        else expect(Math.abs(height - mean)).toBeLessThan(4.5 * se);
      });
    }
  });

  it("the page's own 512-draw histograms pass a χ² goodness-of-fit test", () => {
    // Critical values at α = 0.01: df 11 → 24.72; df 23 → 41.64.
    for (const [law, critical] of [[triangular, 24.72], [uniform, 24.72], [gap, 41.64]] as const) {
      const { bins, width } = batchBins(law, 512);
      let chi2 = 0;
      bins.forEach((c, k) => {
        const e = expected(law, k, width) * width * 512;
        if (e > 0) chi2 += (c - e) ** 2 / e;
      });
      expect(chi2).toBeLessThan(critical);
    }
  });
});
