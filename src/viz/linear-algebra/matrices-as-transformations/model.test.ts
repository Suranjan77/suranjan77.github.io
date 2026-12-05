import { describe, expect, it } from "vitest";
import { det3, identity3, mul3, rank3 } from "@/viz/kit/math/mat3";
import { composed, describeDeterminant, presetIds, presets } from "./model";

describe("matrices as transformations: presets", () => {
  it("keeps volume for turns and shears, scales it for a stretch, flips it in a mirror", () => {
    expect(det3(presets.turn.matrix)).toBeCloseTo(1, 12);
    expect(det3(presets.shear.matrix)).toBeCloseTo(1, 12);
    expect(det3(presets.stretch.matrix)).toBeCloseTo(1.6 * 0.7 * 1.2, 12);
    expect(det3(presets.mirror.matrix)).toBe(-1);
  });

  it("flattens space onto a plane", () => {
    expect(det3(presets.flatten.matrix)).toBe(0);
    expect(rank3(presets.flatten.matrix)).toBe(2);
    expect(describeDeterminant(presets.flatten.matrix)).toMatch(/a plane/);
  });

  it("composes in the order asked, and the orders differ", () => {
    const a = presets.shear.matrix;
    const b = presets.turn.matrix;
    expect(composed(a, b, "off")).toBe(a);
    expect(composed(a, b, "AB")).toEqual(mul3(a, b));
    expect(composed(a, b, "BA")).toEqual(mul3(b, a));
    expect(composed(a, b, "AB")).not.toEqual(composed(a, b, "BA"));
  });

  it("describes each preset", () => {
    for (const id of presetIds) expect(describeDeterminant(presets[id].matrix).length).toBeGreaterThan(10);
    expect(describeDeterminant(identity3)).toBe("Volumes scale by 1.00.");
    expect(describeDeterminant(presets.mirror.matrix)).toMatch(/inside out/);
  });
});
