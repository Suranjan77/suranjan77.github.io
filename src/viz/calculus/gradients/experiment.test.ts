import { describe, expect, it } from "vitest";
import {
  buildContours,
  defaultInputs,
  describeSlice,
  evaluate,
  normalizeAngle,
  readInputs,
  sampleProfile,
  writeInputs,
} from "./experiment";

describe("gradients model and visual-test mathematics", () => {
  it("computes exact partials (2, 4), gradient norm √20, and steepest angle at (1, 1) on x² + 2y²", () => {
    const ev = evaluate(defaultInputs);
    expect(ev.height).toBe(3);
    expect(ev.fx).toBe(2);
    expect(ev.fy).toBe(4);
    expect(ev.gradNorm).toBeCloseTo(Math.sqrt(20), 10);
    expect(ev.directionalSlope).toBeCloseTo(2, 10); // East (0°)
    expect(ev.steepestAngle).toBeCloseTo((Math.atan2(4, 2) * 180) / Math.PI, 2);

    const steepest = evaluate({ ...defaultInputs, angle: ev.steepestAngle! });
    expect(steepest.directionalSlope).toBeCloseTo(Math.sqrt(20), 3);
  });

  it("cancels east and north projected rises along (2, −1)/√5 while curving upward", () => {
    const ev0 = evaluate(defaultInputs);
    expect(ev0.levelAngle).not.toBeNull();
    const level = evaluate({ ...defaultInputs, angle: ev0.levelAngle! });
    expect(level.ux).toBeCloseTo(2 / Math.sqrt(5), 3);
    expect(level.uy).toBeCloseTo(-1 / Math.sqrt(5), 3);
    expect(level.eastContribution).toBeCloseTo(4 / Math.sqrt(5), 3);
    expect(level.northContribution).toBeCloseTo(-4 / Math.sqrt(5), 3);
    expect(level.directionalSlope).toBeCloseTo(0, 3);
    expect(level.secondDerivative).toBeGreaterThan(0);

    // Profile curves strictly upward away from t = 0
    const pts = sampleProfile({ ...defaultInputs, angle: ev0.levelAngle! }, 5, 1);
    const center = pts[2].z;
    expect(pts[0].z).toBeGreaterThan(center);
    expect(pts[4].z).toBeGreaterThan(center);
  });

  it("negates both projected components and slope when reversing a non-flat cut", () => {
    const forward = evaluate({ ...defaultInputs, angle: 35 });
    const reversed = evaluate({ ...defaultInputs, angle: normalizeAngle(35 + 180) });
    expect(reversed.eastContribution).toBeCloseTo(-forward.eastContribution, 10);
    expect(reversed.northContribution).toBeCloseTo(-forward.northContribution, 10);
    expect(reversed.directionalSlope).toBeCloseTo(-forward.directionalSlope, 10);
  });

  it("reproduces the fresh case at (2, 0): east gives slope 4, north gives slope 0 and raises height by 2t²", () => {
    const east = evaluate({ surface: "bowl", x: 2, y: 0, angle: 0, showGradient: false });
    expect(east.fx).toBe(4);
    expect(east.fy).toBe(0);
    expect(east.directionalSlope).toBe(4);
    expect(east.steepestAngle).toBe(0);

    const north = evaluate({ surface: "bowl", x: 2, y: 0, angle: 90, showGradient: false });
    expect(north.directionalSlope).toBe(0);
    const pts = sampleProfile({ surface: "bowl", x: 2, y: 0, angle: 90, showGradient: false }, 3, 0.5);
    // At t = ±0.5, f(2, ±0.5) = 4 + 2*(0.25) = 4.5
    expect(pts[0].z).toBeCloseTo(4.5, 10);
    expect(pts[1].z).toBeCloseTo(4, 10);
    expect(pts[2].z).toBeCloseTo(4.5, 10);
  });

  it("distinguishes minimum and saddle at (0, 0) where every first derivative vanishes", () => {
    const bowlZero = evaluate({ surface: "bowl", x: 0, y: 0, angle: 90, showGradient: true });
    expect(bowlZero.gradNorm).toBe(0);
    expect(bowlZero.steepestAngle).toBeNull();
    expect(bowlZero.levelAngle).toBeNull();
    expect(bowlZero.directionalSlope).toBe(0);
    expect(bowlZero.secondDerivative).toBeGreaterThan(0);

    const saddleEast = evaluate({ surface: "saddle", x: 0, y: 0, angle: 0, showGradient: true });
    const saddleNorth = evaluate({ surface: "saddle", x: 0, y: 0, angle: 90, showGradient: true });
    expect(saddleEast.gradNorm).toBe(0);
    expect(saddleEast.directionalSlope).toBe(0);
    expect(saddleNorth.directionalSlope).toBe(0);
    expect(saddleEast.secondDerivative).toBe(2);
    expect(saddleNorth.secondDerivative).toBe(-2);
    expect(describeSlice({ surface: "saddle", x: 0, y: 0, angle: 0, showGradient: true }, saddleEast)).toContain("saddle");
  });

  it("generates contours for both bowl and saddle surfaces", () => {
    const bowl = buildContours("bowl", 3);
    expect(bowl.background.length).toBeGreaterThan(5);
    expect(bowl.active.length).toBe(1);

    const saddle = buildContours("saddle", 0);
    expect(saddle.background.length).toBeGreaterThan(5);
    expect(saddle.active.length).toBe(2);
  });
});

describe("Gradients state in shared URLs", () => {
  it("preserves exact level through a link and the signs of its neighbours", () => {
    const params = new URLSearchParams();
    writeInputs(params, { ...defaultInputs, angle: evaluate(defaultInputs).levelAngle! });
    expect(evaluate(readInputs(params.toString())).directionalSlope).toBe(0);
    for (const angle of [333.4, 333.6]) {
      const state = { ...defaultInputs, angle };
      const result = evaluate(state);
      expect(Math.sign(result.directionalSlope)).toBe(angle < 333.43 ? -1 : 1);
      expect(describeSlice(state, result)).not.toContain("cancel to zero");
    }
  });

  it("reads defaults and legacy step links", () => {
    expect(readInputs("")).toEqual(defaultInputs);
    expect(readInputs("?step=2").showGradient).toBe(true);
    expect(readInputs("?step=3").angle).toBeCloseTo(333.43, 2);
    expect(readInputs("?step=5")).toMatchObject({ surface: "saddle", x: 0, y: 0 });
  });

  it("writes state and preserves unrelated query parameters", () => {
    const params = new URLSearchParams("embed=1&step=3&ref=notes");
    const state = { surface: "saddle" as const, x: 1.5, y: -0.5, angle: 120, showGradient: true };
    writeInputs(params, state);
    expect(params.get("embed")).toBe("1");
    expect(params.get("ref")).toBe("notes");
    expect(params.has("step")).toBe(false);
    expect(readInputs(params.toString())).toEqual(state);
  });
});
