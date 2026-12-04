import { describe, expect, it } from "vitest";
import { apply, eig2, svd2 } from "@/viz/kit/math/mat2";
import { alignment, lineAngle, powerIteration, presetIds, presets, sweep } from "./model";

describe("eigenvectors", () => {
  it("has alignment ±1 exactly along the eigenvectors", () => {
    for (const id of ["symmetric", "general", "flip"] as const) {
      const m = presets[id].matrix;
      const e = eig2(m);
      if (e.kind !== "real") throw new Error(`${id} should have real eigenvalues`);
      e.vectors.forEach((v, i) => expect(alignment(m, v)).toBeCloseTo(Math.sign(e.values[i]), 9));
    }
  });

  it("includes a negative eigenvalue in the flip preset", () => {
    const e = eig2(presets.flip.matrix);
    if (e.kind !== "real") throw new Error("expected real");
    expect(Math.min(...e.values)).toBeLessThan(0);
  });

  it("gives a rotation no real eigen-direction", () => {
    expect(eig2(presets.rotation.matrix).kind).toBe("complex");
    for (const spoke of sweep(presets.rotation.matrix, 90)) expect(Math.abs(spoke.alignment)).toBeLessThan(0.9);
  });

  it("maps the unit circle to an ellipse whose longest radius is σ₁", () => {
    for (const id of presetIds) {
      const m = presets[id].matrix;
      const longest = Math.max(...sweep(m, 2000).map((s) => Math.hypot(...s.av)));
      expect(longest).toBeCloseTo(svd2(m).sigma[0], 4);
    }
  });

  it("converges to the dominant eigenvector, with the Rayleigh quotient tending to λ₁", () => {
    for (const id of ["symmetric", "general"] as const) {
      const m = presets[id].matrix;
      const e = eig2(m);
      if (e.kind !== "real") throw new Error("expected real");
      const iterates = powerIteration(m, [-0.3, 1], 60);
      const last = iterates[iterates.length - 1];
      expect(lineAngle(last.v, e.vectors[0])).toBeLessThan(1e-4);
      expect(last.rayleigh).toBeCloseTo(e.values[0], 6);
      // Each step gets closer.
      const angles = iterates.map((it) => lineAngle(it.v, e.vectors[0]));
      for (let k = 1; k < 10; k++) expect(angles[k]).toBeLessThanOrEqual(angles[k - 1] + 1e-9);
    }
  });

  it("keeps iterates on the unit circle", () => {
    for (const it of powerIteration(presets.general.matrix, [1, 1], 10)) expect(Math.hypot(...it.v)).toBeCloseTo(1, 12);
    const v = powerIteration(presets.general.matrix, [1, 0], 1)[1].v;
    const av = apply(presets.general.matrix, [1, 0]);
    expect(v[0] / v[1]).toBeCloseTo(av[0] / av[1], 12);
  });
});
