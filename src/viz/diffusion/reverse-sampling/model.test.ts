import { describe, expect, it } from "vitest";
import { solveSlice } from "./flow.js";
import { DEFAULTS, HOME, STEP_COUNTS, T_END, frameAt, nextCount, noiseAt, odeGrid, samplerGrid, stationOf } from "./model";
import { partAt, partShares, staticCloud, tally, targets, tracery } from "./window";

describe("the rose window", () => {
  it("names its parts: rings, petals, roundels and the glass between", () => {
    expect(partAt(0, 1.93)).toBe(0); // the outer ring
    expect(partAt(0.66, 0)).toBe(0); // the inner ring
    expect(partAt(1.2, 0)).toBe(1); // a petal on its axis
    expect(partAt(0, -1.2)).toBe(1); // twelve petals: one every 30°
    const a = Math.PI / 12;
    expect(partAt(1.7 * Math.cos(a), 1.7 * Math.sin(a))).toBe(2); // a roundel between two petals
    expect(partAt(0, 0)).toBe(-1); // the empty oculus
    expect(partAt(1.2 * Math.cos(a), 1.2 * Math.sin(a))).toBe(-1); // glass between petals
  });

  it("samples its data on the tracery, every part represented", () => {
    const { Y, part } = targets(2000);
    for (let i = 0; i < 2000; i++) expect(partAt(Y[2 * i], Y[2 * i + 1])).toBe(part[i]);
    const s = partShares(part);
    expect(s.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    for (const v of s) expect(v).toBeGreaterThan(0.05);
  });

  it("outlines every part as closed rings", () => {
    const t = tracery();
    expect(t.filter((p) => p.part === 1)).toHaveLength(12);
    expect(t.filter((p) => p.part === 2)).toHaveLength(12);
    for (const p of t) for (const r of p.rings) expect(r.length).toBeGreaterThan(20);
  });

  it("draws the static from a standard Gaussian, the same on every load", () => {
    const X = staticCloud(20000);
    let m = 0, v = 0;
    for (const x of X) { m += x; v += x * x; }
    expect(Math.abs(m / X.length)).toBeLessThan(0.03);
    expect(v / X.length).toBeCloseTo(1, 1);
    expect(staticCloud(10)).toEqual(staticCloud(10));
  });
});

describe("the samplers", () => {
  const M = 1500, n = 300, { Y, part } = targets(M), X0 = staticCloud(n);
  const run = (ts: Float64Array, mode: string, seed = 3) => {
    const K = ts.length - 1;
    return solveSlice({ Y, M, X0, n, ts, K, mode, seed }).slice(K * n * 2);
  };

  it("the exact flow brings the static home, in the pattern's own proportions", () => {
    const T = tally(run(odeGrid(), "ode"), Y, part);
    expect(T.off).toBeLessThan(0.02);
    const s = partShares(part);
    T.parts.forEach((v, i) => expect(Math.abs(v - s[i])).toBeLessThan(0.08));
  });

  it("one step lands every grain on the same average: the window's centre", () => {
    const fin = run(samplerGrid(1), "ddim");
    for (let i = 0; i < n; i++) expect(Math.hypot(fin[2 * i], fin[2 * i + 1])).toBeLessThan(0.05);
    expect(tally(fin, Y, part).off).toBe(1);
  });

  it("more steps bring more grains home", () => {
    const off = (K: number) => tally(run(samplerGrid(K), "ddim"), Y, part).off;
    expect(off(8)).toBeLessThan(off(2));
    expect(off(34)).toBeLessThan(0.05);
  });

  it("DDPM draws fresh noise (seeded), DDIM does not", () => {
    const a = run(samplerGrid(8), "ddpm", 3), b = run(samplerGrid(8), "ddpm", 3), c = run(samplerGrid(8), "ddpm", 4), d = run(samplerGrid(8), "ddim");
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a).not.toEqual(d);
  });
});

describe("the pull", () => {
  it("reads the noise level from I (t = 1) to III (t = T_END)", () => {
    expect(noiseAt(0)).toBeCloseTo(1, 12);
    expect(noiseAt(HOME / 2)).toBeLessThan(0.08); // station II: the window shows through
    expect(noiseAt(HOME)).toBeCloseTo(T_END, 9);
    expect(noiseAt(1)).toBeCloseTo(T_END, 9);
    expect(noiseAt(HOME / 2)).toBeGreaterThan(noiseAt(HOME * 0.6));
  });

  it("finds t on a descending grid", () => {
    const ts = odeGrid();
    expect(frameAt(ts, 1)).toEqual({ k: 0, f: 0 });
    const { k, f } = frameAt(ts, 0.5);
    expect(ts[k]).toBeGreaterThanOrEqual(0.5);
    expect(ts[k + 1]).toBeLessThan(0.5);
    expect(ts[k] + (ts[k + 1] - ts[k]) * f).toBeCloseTo(0.5, 9);
    expect(frameAt(ts, 0).k).toBe(ts.length - 2);
  });

  it("knows its stations and step counts", () => {
    expect(stationOf(0)).toBe(0);
    expect(stationOf(HOME)).toBe(2);
    expect(stationOf(1)).toBe(5);
    expect(nextCount(1, -1)).toBe(1);
    expect(nextCount(1, 1)).toBe(2);
    expect(nextCount(34, 1)).toBe(34);
    expect(DEFAULTS.slice(3).every((d) => d && (STEP_COUNTS as readonly number[]).includes(d.count))).toBe(true);
    expect(samplerGrid(4)[4]).toBe(0);
  });
});
