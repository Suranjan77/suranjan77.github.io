import { describe, expect, it } from "vitest";
import { apply, det, type Mat2 } from "@/viz/kit/math/mat2";
import { addLayer, energyKept, facade, mapAtStage, reconstruct, stagesOf, storage, svd, truncationError } from "./model";

const frobenius = (a: Float64Array, b: Float64Array) => Math.sqrt(a.reduce((acc, x, i) => acc + (x - b[i]) ** 2, 0));

describe("rotate, stretch, rotate", () => {
  const matrices: Mat2[] = [
    [1.4, 0.8, 0.3, 0.9],
    [0.5, -1.2, 1, 0.4],
    [-1, 0.3, 0.2, 1.1],
    [1, 2, 0.5, 1],
    [1.2, 0, 0, 0.7],
  ];

  it("starts at the identity and ends at A", () => {
    for (const a of matrices) {
      const st = stagesOf(a);
      mapAtStage(st, 0).forEach((v, i) => expect(v).toBeCloseTo([1, 0, 0, 1][i], 12));
      mapAtStage(st, 3).forEach((v, i) => expect(v).toBeCloseTo(a[i], 9));
    }
  });

  it("sends v₁ onto the x-axis after the first rotation, and stretches by σ after the second", () => {
    for (const a of matrices) {
      const st = stagesOf(a);
      const v1 = [Math.cos(st.thetaV), Math.sin(st.thetaV)] as const;
      const after1 = apply(mapAtStage(st, 1), v1);
      expect(after1[0]).toBeCloseTo(1, 9);
      expect(after1[1]).toBeCloseTo(0, 9);
      const after2 = apply(mapAtStage(st, 2), v1);
      expect(after2[0]).toBeCloseTo(st.sigma[0], 9);
    }
  });

  it("uses a reflection for U only when det A < 0 (and a rotation when A is singular)", () => {
    for (const a of matrices) expect(stagesOf(a).uIsRotation).toBe(det(a) >= -1e-12);
  });
});

describe("the facade", () => {
  it("draws a church front in values 0..1 at 48 × 64", () => {
    const f = facade();
    expect(f.rows).toBe(48);
    expect(f.cols).toBe(64);
    expect(f.data).toHaveLength(48 * 64);
    for (const v of f.data) expect(v).toBeGreaterThanOrEqual(0);
    for (const v of f.data) expect(v).toBeLessThanOrEqual(1);
  });

  it("is not rank one: the round shapes need more than a single layer", () => {
    const s = svd(facade());
    expect(s.sigma[1]).toBeGreaterThan(0);
    expect(energyKept(s, 1)).toBeLessThan(0.999);
  });
});

describe("image SVD", () => {
  const image = facade(24, 32);
  const s = svd(image);

  it("rebuilds the image exactly at full rank", () => {
    expect(frobenius(reconstruct(s, s.sigma.length), image.data)).toBeLessThan(1e-9);
  });

  it("sorts singular values and returns orthonormal singular vectors", () => {
    for (let k = 1; k < s.sigma.length; k++) expect(s.sigma[k]).toBeLessThanOrEqual(s.sigma[k - 1] + 1e-12);
    for (const basis of [s.u, s.v]) {
      for (let a = 0; a < 6; a++) {
        for (let b = 0; b < 6; b++) {
          let d = 0;
          for (let i = 0; i < basis[a].length; i++) d += basis[a][i] * basis[b][i];
          expect(d).toBeCloseTo(a === b ? 1 : 0, 9);
        }
      }
    }
  });

  it("has a truncation error equal to the discarded singular values (Eckart–Young)", () => {
    for (const k of [1, 3, 8, 15]) expect(frobenius(reconstruct(s, k), image.data)).toBeCloseTo(truncationError(s, k), 9);
  });

  it("keeps most of the energy in the first few components", () => {
    expect(energyKept(s, 1)).toBeGreaterThan(0.8);
    expect(energyKept(s, s.sigma.length)).toBeCloseTo(1, 12);
  });

  it("builds each layer as an outer product", () => {
    const layer = addLayer(s, 2, new Float64Array(image.rows * image.cols));
    // Every row of a rank-one layer is a multiple of v₃.
    const ratio = layer[5 * image.cols + 7] / layer[5 * image.cols + 3];
    expect(layer[9 * image.cols + 7] / layer[9 * image.cols + 3]).toBeCloseTo(ratio, 9);
  });

  it("counts storage", () => {
    expect(storage(48, 64, 5)).toEqual({ factored: 5 * 113, full: 3072 });
  });
});
