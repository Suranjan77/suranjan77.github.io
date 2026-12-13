import { describe, expect, it } from "vitest";
import {
  AB,
  BA,
  FLATTENED3,
  FLAT_THRESHOLD,
  I3,
  INSIDE_OUT3,
  MAX_TURN_DEG,
  MAX_TURN_RAD,
  SHEAR3,
  STRETCH3,
  STRIP_SETTINGS,
  TURN3,
  baseFootprint,
  det3,
  lerpMat3,
  matrixForStep,
  mul3,
  mv3,
  settingForStep,
  strokeDensity,
} from "./model";

describe("matrices-as-transformations 3×3 model", () => {
  it("pins exact determinants and stroke densities (∝ 1/|det A|)", () => {
    expect(det3(I3)).toBeCloseTo(1, 12);
    expect(det3(SHEAR3)).toBeCloseTo(1, 12);
    expect(det3(STRETCH3)).toBeCloseTo(2, 12);
    expect(det3(FLATTENED3)).toBeCloseTo(0.02, 12);
    expect(det3(TURN3)).toBeCloseTo(1, 12);
    expect(det3(AB)).toBeCloseTo(1, 12);
    expect(det3(BA)).toBeCloseTo(1, 12);
    expect(det3(INSIDE_OUT3)).toBeCloseTo(-2, 12);

    expect(strokeDensity(I3)).toBeCloseTo(1, 12);
    expect(strokeDensity(SHEAR3)).toBeCloseTo(1, 12);
    expect(strokeDensity(STRETCH3)).toBeCloseTo(0.5, 12);
    expect(strokeDensity(FLATTENED3)).toBeCloseTo(50, 10);
    expect(strokeDensity(INSIDE_OUT3)).toBeCloseTo(0.5, 12);
    expect(Math.abs(det3(FLATTENED3))).toBeLessThan(FLAT_THRESHOLD);
  });

  it("AB and BA land the block in different places with the same determinant", () => {
    const abCorner = mv3(AB, [1, 1, 1]);
    const baCorner = mv3(BA, [1, 1, 1]);
    expect(abCorner[0]).toBeCloseTo(2.1927, 4);
    expect(abCorner[1]).toBeCloseTo(1, 12);
    expect(abCorner[2]).toBeCloseTo(0.2456, 4);
    expect(baCorner[0]).toBeCloseTo(2.0481, 4);
    expect(baCorner[1]).toBeCloseTo(1, 12);
    expect(baCorner[2]).toBeCloseTo(-0.2133, 4);
    expect(det3(mul3(SHEAR3, TURN3))).toBeCloseTo(det3(SHEAR3) * det3(TURN3), 12);
  });

  it("counts orientation reversal in the 2D base footprint", () => {
    const rigid = baseFootprint(I3);
    const stretch = baseFootprint(STRETCH3);
    const inside = baseFootprint(INSIDE_OUT3);
    expect(rigid.signedArea).toBeCloseTo(1, 12);
    expect(rigid.reversed).toBe(false);
    expect(stretch.signedArea).toBeCloseTo(1.6, 12);
    expect(stretch.reversed).toBe(false);
    expect(inside.signedArea).toBeCloseTo(-1.6, 12);
    expect(inside.reversed).toBe(true);
    expect(inside.points).toHaveLength(4);
  });

  it("maps the six steps and order toggle to the right setting and matrix", () => {
    expect(STRIP_SETTINGS.map((s) => s.id)).toEqual([
      "rigid",
      "shear",
      "stretch",
      "flatten",
      "turn-then-shear",
      "shear-then-turn",
    ]);
    expect(settingForStep(0)).toBe("rigid");
    expect(settingForStep(1)).toBe("shear");
    expect(settingForStep(2)).toBe("stretch");
    expect(settingForStep(3)).toBe("flatten");
    expect(settingForStep(4, "AB")).toBe("turn-then-shear");
    expect(settingForStep(4, "BA")).toBe("shear-then-turn");
    expect(settingForStep(5)).toBe("inside-out");
    expect(matrixForStep(2)).toBe(STRETCH3);
    expect(matrixForStep(4, "AB")).toBe(AB);
    expect(matrixForStep(4, "BA")).toBe(BA);
    expect(matrixForStep(5)).toBe(INSIDE_OUT3);
  });

  it("interpolates matrices and pins the ±50° turn clamp", () => {
    const mid = lerpMat3(I3, STRETCH3, 0.5);
    expect(mid[0]).toBeCloseTo(1.3, 12);
    expect(mid[4]).toBeCloseTo(1.125, 12);
    expect(MAX_TURN_DEG).toBe(50);
    expect(MAX_TURN_RAD).toBeCloseTo((50 * Math.PI) / 180, 12);
  });
});
