import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { AB, BA, FLATTENED3, INSIDE_OUT3, STRETCH3, baseFootprint, det3, mv3, strokeDensity } from "./model";
import { START, checkMet } from "./checks";

describe("matrices-as-transformations finish", () => {
  it("the lesson stands registered as a plate", () => {
    expect(isPlateLesson("matrices-as-transformations")).toBe(true);
  });

  it("the folder hangs together across model and checks", () => {
    expect(START).toHaveLength(6);
    expect(typeof checkMet).toBe("function");
    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: { turnedAway: false, turnTotalDeg: 0, abSeen: true, baSeen: false } })).toBe(false);
  });

  it("the design's numbers hold end to end", () => {
    expect(det3(STRETCH3)).toBeCloseTo(2, 12);
    expect(strokeDensity(STRETCH3)).toBeCloseTo(0.5, 12);
    expect(det3(FLATTENED3)).toBeCloseTo(0.02, 12);
    expect(strokeDensity(FLATTENED3)).toBeCloseTo(50, 10);
    expect(det3(AB)).toBeCloseTo(det3(BA), 12);
    expect(mv3(AB, [1, 1, 1])).not.toEqual(mv3(BA, [1, 1, 1]));
    const fp = baseFootprint(INSIDE_OUT3);
    expect(fp.signedArea).toBeCloseTo(-1.6, 12);
    expect(fp.reversed).toBe(true);
  });
});
