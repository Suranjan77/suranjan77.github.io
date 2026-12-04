import { describe, expect, it } from "vitest";
import { apply, det, eig2, fromColumns, identity, inverse, mul, rotation, svd2, trace, type Mat2 } from "./mat2";

const close = (a: readonly number[], b: readonly number[], digits = 9) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits));

describe("mat2", () => {
  it("builds from columns and applies to vectors", () => {
    const m = fromColumns([2, 1], [-1, 3]);
    close(apply(m, [1, 0]), [2, 1]);
    close(apply(m, [0, 1]), [-1, 3]);
  });

  it("composes right to left, and order matters", () => {
    const shear: Mat2 = [1, 1, 0, 1];
    const quarter = rotation(Math.PI / 2);
    const v = [0.3, -1.2] as const;
    close(apply(mul(quarter, shear), v), apply(quarter, apply(shear, v)));
    expect(mul(quarter, shear)).not.toEqual(mul(shear, quarter));
  });

  it("has a multiplicative determinant and a working inverse", () => {
    const a: Mat2 = [2, 1, -0.5, 1.5];
    const b: Mat2 = [0.3, -2, 1, 0.7];
    expect(det(mul(a, b))).toBeCloseTo(det(a) * det(b), 12);
    close(mul(a, inverse(a)!), identity);
    expect(inverse([1, 2, 2, 4])).toBeNull();
  });

  it("finds real eigenpairs with Av = λv, trace = λ₁ + λ₂ and det = λ₁λ₂", () => {
    for (const m of [[2, 1, 1, 3], [3, 1, 0, 2], [1, 2, 3, -1], [0.5, 0, 0, -2]] as Mat2[]) {
      const e = eig2(m);
      expect(e.kind).toBe("real");
      if (e.kind !== "real") continue;
      expect(e.values[0] + e.values[1]).toBeCloseTo(trace(m), 9);
      expect(e.values[0] * e.values[1]).toBeCloseTo(det(m), 9);
      expect(Math.abs(e.values[0])).toBeGreaterThanOrEqual(Math.abs(e.values[1]));
      e.vectors.forEach((v, i) => close(apply(m, v), [e.values[i] * v[0], e.values[i] * v[1]]));
    }
  });

  it("gives symmetric matrices perpendicular eigenvectors", () => {
    const e = eig2([2, 1, 1, 3]);
    if (e.kind !== "real") throw new Error("expected real");
    expect(e.vectors[0][0] * e.vectors[1][0] + e.vectors[0][1] * e.vectors[1][1]).toBeCloseTo(0, 9);
  });

  it("reports rotations as complex", () => {
    const e = eig2(rotation(0.7));
    expect(e.kind).toBe("complex");
    if (e.kind === "complex") {
      expect(e.re).toBeCloseTo(Math.cos(0.7), 9);
      expect(e.im).toBeCloseTo(Math.sin(0.7), 9);
    }
  });

  it("decomposes into U Σ Vᵀ with orthonormal U and V", () => {
    for (const m of [[2, 1, -0.5, 1.5], [1, 2, 2, 4], [0, -1, 1, 0], [3, 0, 0, -1], [0.2, 1.7, -1.1, 0.4]] as Mat2[]) {
      const { u, sigma, v } = svd2(m);
      expect(sigma[0]).toBeGreaterThanOrEqual(sigma[1] - 1e-12);
      expect(sigma[1]).toBeGreaterThanOrEqual(0);
      for (const basis of [u, v]) {
        expect(Math.hypot(...basis[0])).toBeCloseTo(1, 9);
        expect(Math.hypot(...basis[1])).toBeCloseTo(1, 9);
        expect(basis[0][0] * basis[1][0] + basis[0][1] * basis[1][1]).toBeCloseTo(0, 9);
      }
      // Rebuild A = σ₁ u₁ v₁ᵀ + σ₂ u₂ v₂ᵀ.
      const rebuilt = [0, 0, 0, 0];
      for (let k = 0; k < 2; k++) {
        rebuilt[0] += sigma[k] * u[k][0] * v[k][0];
        rebuilt[1] += sigma[k] * u[k][0] * v[k][1];
        rebuilt[2] += sigma[k] * u[k][1] * v[k][0];
        rebuilt[3] += sigma[k] * u[k][1] * v[k][1];
      }
      close(rebuilt, m);
      expect(sigma[0] * sigma[1]).toBeCloseTo(Math.abs(det(m)), 9);
    }
  });
});
