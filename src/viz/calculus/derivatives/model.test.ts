import { describe, expect, it } from "vitest";
import {
  CHAINAGE_ORIGIN,
  CORNER_X,
  HOLLOW_X,
  H_MAX,
  H_MIN,
  PROFILES,
  PROFILE_IDS,
  SUMMIT_X,
  centralGrade,
  chainageOf,
  gradeError,
  gradeProfile,
  hFromRack,
  isAtCorner,
  oneSidedGrades,
  rackFromH,
  sightGrade,
  sightLine,
  trueGrade,
  trueGradeLine,
  xOfChainage,
} from "./model";

describe("derivatives model", () => {
  it("states exact derivatives that match central differences away from corners", () => {
    for (const id of PROFILE_IDS) {
      const p = PROFILES[id];
      for (const x of [-1.8, -0.5, 0.7, 1.9]) {
        if (isAtCorner(p, x, 0.05)) continue;
        expect(p.df(x)).toBeCloseTo(centralGrade(p, x, 1e-5), 6);
      }
    }
  });

  it("places the summit and hollow of the pass at exact zero-grade turning points", () => {
    const pass = PROFILES.pass;
    expect(pass.df(SUMMIT_X)).toBeCloseTo(0, 12);
    expect(pass.df(HOLLOW_X)).toBeCloseTo(0, 12);
    expect(pass.f(SUMMIT_X)).toBeGreaterThan(0);
    expect(pass.f(HOLLOW_X)).toBeLessThan(0);
    // Second derivative negative at summit, positive at hollow
    expect(pass.df(SUMMIT_X - 0.1)).toBeGreaterThan(0);
    expect(pass.df(SUMMIT_X + 0.1)).toBeLessThan(0);
    expect(pass.df(HOLLOW_X - 0.1)).toBeLessThan(0);
    expect(pass.df(HOLLOW_X + 0.1)).toBeGreaterThan(0);
  });

  it("uses the forward difference whose error shrinks roughly in proportion to h", () => {
    const pass = PROFILES.pass;
    const x = 0.8;
    const e1 = gradeError(pass, x, 0.1)!;
    const e2 = gradeError(pass, x, 0.01)!;
    expect(e2).toBeLessThan(e1);
    expect(e1 / e2).toBeGreaterThan(8);
    expect(e1 / e2).toBeLessThan(12);
    // Exact forward difference for 0.25 x^3 - x
    expect(sightGrade(pass, 1.2, 0.5)).toBeCloseTo(0.75 * 1.2 * 1.2 + 0.75 * 1.2 * 0.5 + 0.25 * 0.25 - 1, 12);
  });

  it("gives distinct one-sided grades (0 and 1) and null trueGrade at the broken-road corner", () => {
    const broken = PROFILES.broken;
    const { left, right } = oneSidedGrades(broken, CORNER_X);
    expect(left).toBeCloseTo(0, 9);
    expect(right).toBeCloseTo(1, 9);
    expect(trueGrade(broken, CORNER_X)).toBeNull();
    expect(gradeError(broken, CORNER_X, 0.001)).toBeNull();
    expect(trueGradeLine(broken, CORNER_X)).toBeNull();
    expect(trueGrade(broken, -0.5)).toBe(0);
    expect(trueGrade(broken, 0.5)).toBe(1);
  });

  it("maps the rack logarithmically between 2 and 0.001 and inverts cleanly", () => {
    expect(hFromRack(0)).toBe(H_MAX);
    expect(hFromRack(1)).toBeCloseTo(H_MIN, 12);
    expect(hFromRack(0.5)).toBeCloseTo(Math.sqrt(H_MAX * H_MIN), 12);
    for (const h of [2, 1, 0.5, 0.1, 0.01, 0.001]) {
      expect(hFromRack(rackFromH(h))).toBeCloseTo(h, 10);
    }
  });

  it("converts chainage centred at 900 and constructs sight and true-grade lines accurately", () => {
    expect(chainageOf(0)).toBe(CHAINAGE_ORIGIN);
    expect(xOfChainage(900)).toBe(0);
    expect(xOfChainage(chainageOf(-1.25))).toBeCloseTo(-1.25, 12);

    const pass = PROFILES.pass;
    const [[tx0, ty0], [tx1, ty1]] = trueGradeLine(pass, 0.6)!;
    expect((ty1 - ty0) / (tx1 - tx0)).toBeCloseTo(pass.df(0.6), 12);
    const [[sx0, sy0], [sx1, sy1]] = sightLine(pass, 0.6, 0.5);
    expect((sy1 - sy0) / (sx1 - sx0)).toBeCloseTo(sightGrade(pass, 0.6, 0.5), 12);

    const pts = gradeProfile(pass, 11);
    expect(pts).toHaveLength(11);
    expect(pts[5][0]).toBeCloseTo(0, 12);
    expect(pts[5][1]).toBeCloseTo(-1, 12);
  });
});
