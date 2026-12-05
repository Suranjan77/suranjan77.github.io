import { describe, expect, it } from "vitest";
import { accuracyOf, makeMoons, makeTwoBlobs, type LabelledPoint } from "../shared/data";
import { decision, kernel, marginViolations, marginWidth, predictClass, supportVectors, trainSvm, weights, type KernelSpec } from "./model";

const linear: KernelSpec = { id: "linear", gamma: 1, degree: 3 };
const rbf: KernelSpec = { id: "rbf", gamma: 1, degree: 3 };

describe("support vector machine", () => {
  it("computes the three kernels", () => {
    expect(kernel(linear, 1, 2, 3, 4)).toBe(11);
    expect(kernel({ id: "poly", gamma: 0.5, degree: 2 }, 1, 2, 3, 4)).toBeCloseTo(6.5 ** 2, 12);
    expect(kernel(rbf, 0, 0, 1, 1)).toBeCloseTo(Math.exp(-2), 12);
  });

  const square: LabelledPoint[] = [
    { x: -1, y: 0.5, c: 0 },
    { x: -1, y: -0.5, c: 0 },
    { x: -2.2, y: 1.4, c: 0 },
    { x: 1, y: 0.3, c: 1 },
    { x: 1, y: -0.8, c: 1 },
    { x: 2.4, y: -1.6, c: 1 },
  ];

  it("finds the widest street between separable classes", () => {
    const svm = trainSvm(square, linear, 1e4);
    const [wx, wy] = weights(svm);
    expect(wx).toBeCloseTo(1, 3);
    expect(wy).toBeCloseTo(0, 3);
    expect(svm.b).toBeCloseTo(0, 3);
    expect(marginWidth(svm)).toBeCloseTo(2, 3);
    expect(supportVectors(svm).every((i) => Math.abs(square[i].x) === 1)).toBe(true);
    expect(marginViolations(svm)).toBe(0);
  });

  it("ignores points that are not support vectors", () => {
    const a = trainSvm(square, linear, 1e4);
    const moved = square.map((p, i) => (i === 2 ? { ...p, x: -2.6, y: -2 } : p));
    const b = trainSvm(moved, linear, 1e4);
    expect(decision(b, 0.3, 0.7)).toBeCloseTo(decision(a, 0.3, 0.7), 4);
  });

  it("satisfies the KKT conditions", () => {
    const data = makeTwoBlobs(4, 15, 1.6, 0.7);
    for (const [spec, C] of [[linear, 1], [rbf, 5]] as const) {
      const svm = trainSvm(data, spec, C);
      let balance = 0;
      data.forEach((p, i) => {
        const y = p.c === 1 ? 1 : -1;
        const m = y * decision(svm, p.x, p.y);
        const a = svm.alpha[i];
        balance += a * y;
        expect(a).toBeGreaterThanOrEqual(0);
        expect(a).toBeLessThanOrEqual(C + 1e-9);
        if (a === 0) expect(m).toBeGreaterThan(1 - 1e-2);
        else if (a < C - 1e-6) expect(m).toBeCloseTo(1, 2);
        else expect(m).toBeLessThan(1 + 1e-2);
      });
      expect(balance).toBeCloseTo(0, 9);
    }
  });

  it("widens the street and leans on more points as C shrinks", () => {
    const data = makeTwoBlobs(4, 15, 1.6, 0.7);
    const hard = trainSvm(data, linear, 100);
    const soft = trainSvm(data, linear, 0.05);
    expect(marginWidth(soft)).toBeGreaterThan(marginWidth(hard));
    expect(supportVectors(soft).length).toBeGreaterThan(supportVectors(hard).length);
  });

  it("bends the boundary around moons with a kernel", () => {
    const moons = makeMoons(3, 15, 0.15);
    const flat = trainSvm(moons, linear, 10);
    const curved = trainSvm(moons, rbf, 10);
    const accFlat = accuracyOf(moons, (x, y) => predictClass(flat, x, y));
    const accCurved = accuracyOf(moons, (x, y) => predictClass(curved, x, y));
    expect(accCurved).toBeGreaterThan(0.95);
    expect(accCurved).toBeGreaterThan(accFlat + 0.05);
  });
});
