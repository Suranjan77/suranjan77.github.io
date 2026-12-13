import { describe, expect, it } from "vitest";
import { CORNER_X, HOLLOW_X, H_MAX, H_MIN, PROFILES, SUMMIT_X, X_MAX, X_MIN, hFromRack, sightGrade, trueGrade } from "./model";
import { START, checkMet } from "./checks";

import { isPlateLesson } from "@/viz/plate-lessons";

describe("derivatives finish", () => {
  it("the page renders as a plate lesson", () => {
    expect(isPlateLesson("derivatives")).toBe(true);
  });
  it("the folder hangs together: model, checks, and all five steps answer cleanly", () => {
    expect(typeof sightGrade).toBe("function");
    expect(typeof trueGrade).toBe("function");
    expect(typeof hFromRack).toBe("function");
    expect(START).toHaveLength(5);
    expect(typeof checkMet).toBe("function");
  });

  it("the design's numbers hold end to end", () => {
    expect(trueGrade(PROFILES.pass, SUMMIT_X)).toBeCloseTo(0, 12);
    expect(trueGrade(PROFILES.pass, HOLLOW_X)).toBeCloseTo(0, 12);
    expect(trueGrade(PROFILES.broken, CORNER_X)).toBeNull();
    expect(hFromRack(0)).toBe(H_MAX);
    expect(hFromRack(1)).toBeCloseTo(H_MIN, 12);
    for (const s of START) {
      expect(s.x).toBeGreaterThanOrEqual(X_MIN);
      expect(s.x + s.h).toBeLessThanOrEqual(X_MAX);
      expect(s.h).toBeGreaterThanOrEqual(H_MIN);
      expect(s.h).toBeLessThanOrEqual(H_MAX);
    }
  });
});
