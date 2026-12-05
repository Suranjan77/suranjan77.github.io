import { describe, expect, it } from "vitest";
import { accuracyOf, makeBlobs, type LabelledPoint } from "../shared/data";
import { bestSplit, BOUNDS, gainAt, gainCurve, growTree, impurity, leafFor, leaves, predict } from "./model";

describe("decision trees", () => {
  it("scores pure and evenly mixed nodes", () => {
    for (const c of ["gini", "entropy"] as const) expect(impurity([5, 0, 0], c)).toBe(0);
    expect(impurity([4, 4, 4], "gini")).toBeCloseTo(2 / 3, 12);
    expect(impurity([4, 4, 4], "entropy")).toBeCloseTo(Math.log2(3), 12);
    expect(impurity([3, 3, 0], "entropy")).toBeCloseTo(1, 12);
  });

  const line: LabelledPoint[] = [-2, -1.5, -1, -0.2, 0.4, 1, 2].map((x, i) => ({ x, y: (i % 3) - 1, c: x < 0 ? 0 : 1 }));

  it("finds the threshold that separates two classes perfectly", () => {
    const split = bestSplit(line, line.map((_, i) => i), "gini")!;
    expect(split.feature).toBe(0);
    expect(split.threshold).toBeCloseTo(0.1, 12);
    expect(split.gain).toBeCloseTo(impurity([4, 3, 0], "gini"), 12);
  });

  const train = makeBlobs(2, 30);
  const test = makeBlobs(502, 100);
  const all = train.map((_, i) => i);

  it("chooses a split no worse than any threshold on the gain curve", () => {
    for (const c of ["gini", "entropy"] as const) {
      const best = bestSplit(train, all, c)!;
      for (const f of [0, 1] as const) for (const { gain } of gainCurve(train, f, c)) expect(gain).toBeLessThanOrEqual(best.gain + 1e-12);
      expect(gainAt(train, all, best.feature, best.threshold, c).gain).toBeCloseTo(best.gain, 12);
    }
  });

  it("partitions the plane into leaves that hold every point once", () => {
    const tree = growTree(train, 8, "gini");
    const ls = leaves(tree);
    expect(ls.length).toBe(9);
    expect(ls.reduce((s, l) => s + l.idx.length, 0)).toBe(train.length);
    const area = ls.reduce((s, l) => s + (l.bounds[1] - l.bounds[0]) * (l.bounds[3] - l.bounds[2]), 0);
    expect(area).toBeCloseTo((BOUNDS[1] - BOUNDS[0]) * (BOUNDS[3] - BOUNDS[2]), 9);
    train.forEach((p, i) => expect(leafFor(tree, p.x, p.y).idx).toContain(i));
  });

  it("fits the training set better with every split until it is pure", () => {
    const acc = [0, 1, 2, 4, 8, 16].map((s) => accuracyOf(train, (x, y) => predict(growTree(train, s, "gini"), x, y)));
    for (let k = 1; k < acc.length; k++) expect(acc[k]).toBeGreaterThanOrEqual(acc[k - 1]);
    expect(acc[acc.length - 1]).toBe(1);
  });

  it("predicts unseen points better when kept shallow", () => {
    const at = (s: number) => accuracyOf(test, (x, y) => predict(growTree(train, s, "gini"), x, y));
    expect(at(3)).toBeGreaterThan(at(16) + 0.03);
  });
});
