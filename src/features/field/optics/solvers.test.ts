import { describe, expect, it } from "vitest";
import { apply, identity } from "@/viz/kit/math/mat2";
import { maxNormToneMap, solveMat2Pins, stepWedgeLevels, stopsOfDarkness } from "./solvers";

describe("solveMat2Pins", () => {
  it("moves a single dragged point onto its target with minimal change", () => {
    const p: [number, number] = [1, 0];
    const t: [number, number] = [1.5, 0.8];
    const next = solveMat2Pins(identity, [p], [t], [1], 1e-4);
    expect(next).not.toBeNull();
    const landed = apply(next!, p);
    expect(landed[0]).toBeCloseTo(t[0], 3);
    expect(landed[1]).toBeCloseTo(t[1], 3);
    // Orthogonal basis vector stays untouched.
    const j = apply(next!, [0, 1]);
    expect(j[0]).toBeCloseTo(0, 3);
    expect(j[1]).toBeCloseTo(1, 3);
  });

  it("locks the plane when two independent points are pinned", () => {
    const p1: [number, number] = [1, 0];
    const p2: [number, number] = [0, 1];
    const p3: [number, number] = [0.6, 0.7];
    const next = solveMat2Pins(identity, [p1, p2, p3], [p1, p2, [2.0, -1.5]], [100, 100, 1], 0.01);
    expect(next).not.toBeNull();
    // Pinned points barely budge.
    const q1 = apply(next!, p1);
    const q2 = apply(next!, p2);
    expect(Math.hypot(q1[0] - p1[0], q1[1] - p1[1])).toBeLessThan(0.02);
    expect(Math.hypot(q2[0] - p2[0], q2[1] - p2[1])).toBeLessThan(0.02);
    // Third point resists being dragged away from its linear image.
    const q3 = apply(next!, p3);
    expect(Math.hypot(q3[0] - p3[0], q3[1] - p3[1])).toBeLessThan(0.05);
  });
});

describe("radiometry helpers", () => {
  it("preserves single-hue chromaticity at 20x intensity without turning white", () => {
    const cyan = [0.07, 0.71, 0.77] as const;
    const low = maxNormToneMap(cyan[0], cyan[1], cyan[2], 1);
    const high = maxNormToneMap(cyan[0] * 20, cyan[1] * 20, cyan[2] * 20, 1);
    // Ratio R/B stays identical even at 20x flux.
    expect(high[0] / high[2]).toBeCloseTo(low[0] / low[2], 5);
    expect(high[0]).toBeLessThan(0.15);
  });

  it("mixes complementary colours to near-neutral white", () => {
    const cyan = [0.07, 0.71, 0.77];
    const coral = [0.95, 0.25, 0.26];
    const mixed = maxNormToneMap(cyan[0] + coral[0], cyan[1] + coral[1], cyan[2] + coral[2], 1.4);
    const spread = Math.max(...mixed) - Math.min(...mixed);
    expect(spread).toBeLessThan(0.08);
    expect(Math.min(...mixed)).toBeGreaterThan(0.7);
  });

  it("computes stops of darkness and halving step-wedge", () => {
    expect(stopsOfDarkness(1)).toBeCloseTo(0, 6);
    expect(stopsOfDarkness(0.5)).toBeCloseTo(1, 6);
    expect(stopsOfDarkness(0.125)).toBeCloseTo(3, 6);
    expect(stepWedgeLevels(4)).toEqual([1, 0.5, 0.25, 0.125]);
  });
});
