import { describe, expect, it } from "vitest";
import { det, identity, mul } from "@/viz/kit/math/mat2";
import { composed, describeDeterminant, presetIds, presets } from "./model";

describe("matrices as transformations (2×2 light bench): presets", () => {
  it("keeps area for turns and shears, scales it for stretch, flips it in a mirror", () => {
    expect(det(presets.turn.matrix)).toBeCloseTo(1, 12);
    expect(det(presets.shear.matrix)).toBeCloseTo(1, 12);
    expect(det(presets.stretch.matrix)).toBeCloseTo(1.6 * 0.75, 12);
    expect(det(presets.mirror.matrix)).toBe(-1);
  });

  it("flattens space onto a 1D caustic line", () => {
    expect(det(presets.flatten.matrix)).toBeCloseTo(0, 12);
    expect(describeDeterminant(presets.flatten.matrix)).toMatch(/1D caustic line/);
  });

  it("composes in the order asked, and AB differs from BA", () => {
    const a = presets.shear.matrix;
    const b = presets.turn.matrix;
    expect(composed(a, b, "off")).toBe(a);
    expect(composed(a, b, "AB")).toEqual(mul(a, b));
    expect(composed(a, b, "BA")).toEqual(mul(b, a));
    expect(composed(a, b, "AB")).not.toEqual(composed(a, b, "BA"));
  });

  it("describes each preset", () => {
    for (const id of presetIds) expect(describeDeterminant(presets[id].matrix).length).toBeGreaterThan(10);
    expect(describeDeterminant(identity)).toMatch(/Areas scale by 1\.00/);
    expect(describeDeterminant(presets.mirror.matrix)).toMatch(/mirror image/);
  });
});
