import { describe, expect, it } from "vitest";
import { diverged, optimiserIds, run, stepsToTarget, terrains } from "./model";

describe("optimisers", () => {
  it("all reach the bottom of the ravine with the default settings", () => {
    const t = terrains.ravine;
    for (const id of optimiserIds) {
      const lr = id === "sgd" || id === "momentum" ? t.lr : t.adaptiveLr;
      const path = run(t.landscape, id, t.start, { lr, steps: 400 });
      expect(stepsToTarget(t.landscape, path, t.target)).not.toBeNull();
    }
  });

  it("makes Adam's first step about lr along each coordinate (bias correction)", () => {
    const t = terrains.rosenbrock;
    const [p0, p1] = run(t.landscape, "adam", t.start, { lr: 0.05, steps: 1 });
    expect(Math.abs(p1[0] - p0[0])).toBeCloseTo(0.05, 6);
    expect(Math.abs(p1[1] - p0[1])).toBeCloseTo(0.05, 6);
  });

  it("matches the closed form for plain descent on the ravine", () => {
    const t = terrains.ravine;
    const path = run(t.landscape, "sgd", [2, 1], { lr: 0.1, steps: 5 });
    // x shrinks by (1 − 0.1·1), y by (1 − 0.1·12) each step.
    expect(path[5][0]).toBeCloseTo(2 * 0.9 ** 5, 12);
    expect(path[5][1]).toBeCloseTo((1 - 1.2) ** 5, 12);
  });

  it("diverges once the step is too large for the steepest direction", () => {
    const t = terrains.ravine;
    expect(diverged(run(t.landscape, "sgd", t.start, { lr: 0.17, steps: 2000 }))).toBe(true);
    expect(diverged(run(t.landscape, "sgd", t.start, { lr: 0.16, steps: 2000 }))).toBe(false);
  });

  it("beats plain descent with momentum on Rosenbrock's valley", () => {
    const t = terrains.rosenbrock;
    const f = (id: "sgd" | "momentum") => {
      const path = run(t.landscape, id, t.start, { lr: t.lr, steps: 400 });
      const [x, y] = path[path.length - 1];
      return t.landscape.f(x, y);
    };
    expect(f("momentum")).toBeLessThan(f("sgd"));
  });

  it("stays stuck on a saddle without noise and escapes with it", () => {
    const t = terrains.saddle;
    const still = run(t.landscape, "sgd", [-2, 0], { lr: t.lr, steps: 300 });
    const [, y] = still[still.length - 1];
    expect(y).toBe(0);
    const noisy = run(t.landscape, "sgd", [-2, 0], { lr: t.lr, steps: 300, noise: 0.3, seed: 7 });
    expect(Math.abs(noisy[noisy.length - 1][1])).toBeGreaterThan(1);
  });

  it("is deterministic for a given seed", () => {
    const t = terrains.saddle;
    const a = run(t.landscape, "adam", t.start, { lr: 0.05, steps: 50, noise: 0.2, seed: 3 });
    const b = run(t.landscape, "adam", t.start, { lr: 0.05, steps: 50, noise: 0.2, seed: 3 });
    expect(a).toEqual(b);
  });
});
