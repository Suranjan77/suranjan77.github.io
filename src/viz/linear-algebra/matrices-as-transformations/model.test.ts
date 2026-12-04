import { describe, expect, it } from "vitest";
import { apply, det, identity, mul, type Mat2 } from "@/viz/kit/math/mat2";
import { composed, glyph, gridImage, presetIds, presets, signedArea, transform, unitSquare } from "./model";

describe("matrices as transformations", () => {
  it("sends the unit square to a parallelogram whose signed area is the determinant", () => {
    for (const m of [[2, 1, 0.5, 1.5], [1, 2, 3, -1], [-1, 0, 0, 1], [0.3, 0, 0, 0.3]] as Mat2[]) {
      expect(signedArea(transform(m, unitSquare))).toBeCloseTo(det(m), 12);
    }
  });

  it("scales every area by |det| and flips orientation when det < 0", () => {
    const before = signedArea(glyph);
    expect(before).toBeGreaterThan(0);
    for (const id of presetIds) {
      const m = presets[id].matrix;
      expect(signedArea(transform(m, glyph))).toBeCloseTo(before * det(m), 10);
    }
    expect(signedArea(transform(presets.reflect.matrix, glyph))).toBeLessThan(0);
  });

  it("preserves area for rotations and shears", () => {
    expect(det(presets.rotate.matrix)).toBeCloseTo(1, 12);
    expect(det(presets.shear.matrix)).toBeCloseTo(1, 12);
  });

  it("squashes space flat when the columns line up", () => {
    expect(det(presets.squash.matrix)).toBeCloseTo(0, 12);
  });

  it("composes in the order asked for, and the orders differ", () => {
    const a = presets.shear.matrix;
    const b = presets.rotate.matrix;
    const v = [0.4, 1.3] as const;
    const ab = apply(composed(a, b, "AB"), v);
    const viaB = apply(a, apply(b, v));
    expect(ab[0]).toBeCloseTo(viaB[0], 12);
    expect(ab[1]).toBeCloseTo(viaB[1], 12);
    expect(composed(a, b, "AB")).not.toEqual(composed(a, b, "BA"));
    expect(composed(a, b, "off")).toEqual(a);
    expect(det(mul(a, b))).toBeCloseTo(det(mul(b, a)), 12);
  });

  it("maps the grid through the identity unchanged", () => {
    const lines = gridImage(identity, 2, 1);
    expect(lines).toHaveLength(10);
    expect(lines[0]).toEqual([[-2, -2], [-2, 2]]);
  });
});
