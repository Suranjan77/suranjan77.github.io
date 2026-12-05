import { describe, expect, it } from "vitest";
import { apply3, column3, det3, fromColumns3, identity3, inverse3, lerpMat3, mul3, rank3, rotationAbout, withColumn3, type Mat3 } from "./mat3";

const m: Mat3 = [1.2, -0.4, 0.3, 0.5, 0.9, -0.2, -0.1, 0.6, 1.1];

describe("3×3 matrices", () => {
  it("are their columns: î, ĵ and k̂ land on them", () => {
    expect(apply3(m, [1, 0, 0])).toEqual(column3(m, 0));
    expect(apply3(m, [0, 0, 1])).toEqual(column3(m, 2));
    expect(fromColumns3(column3(m, 0), column3(m, 1), column3(m, 2))).toEqual(m);
    expect(column3(withColumn3(m, 1, [7, 8, 9]), 1)).toEqual([7, 8, 9]);
  });

  it("compose as B first, then A", () => {
    const b = rotationAbout(2, 0.7);
    const v = [0.3, -1.2, 2] as const;
    const once = apply3(mul3(m, b), v);
    const twice = apply3(m, apply3(b, v));
    once.forEach((x, k) => expect(x).toBeCloseTo(twice[k], 12));
  });

  it("have a determinant that is a signed volume and multiplies", () => {
    expect(det3(identity3)).toBe(1);
    expect(det3([2, 0, 0, 0, 3, 0, 0, 0, 0.5])).toBeCloseTo(3, 12);
    expect(det3([-1, 0, 0, 0, 1, 0, 0, 0, 1])).toBe(-1);
    const b = rotationAbout(0, 1.1);
    expect(det3(mul3(m, b))).toBeCloseTo(det3(m) * det3(b), 12);
  });

  it("invert when the volume is not zero", () => {
    const inv = inverse3(m);
    expect(inv).not.toBeNull();
    mul3(m, inv!).forEach((v, k) => expect(v).toBeCloseTo(identity3[k], 12));
    expect(inverse3([1, 2, 3, 2, 4, 6, 0, 1, 1])).toBeNull();
  });

  it("count the dimensions that survive", () => {
    expect(rank3(m)).toBe(3);
    expect(rank3([1, 2, 3, 2, 4, 6, 0, 1, 1])).toBe(2);
    expect(rank3([1, 2, 3, 2, 4, 6, 3, 6, 9])).toBe(1);
    expect(rank3([0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(0);
  });

  it("rotate without changing volume", () => {
    for (const axis of [0, 1, 2] as const) expect(det3(rotationAbout(axis, 0.9))).toBeCloseTo(1, 12);
    expect(lerpMat3(identity3, m, 1)).toEqual(m);
  });
});
