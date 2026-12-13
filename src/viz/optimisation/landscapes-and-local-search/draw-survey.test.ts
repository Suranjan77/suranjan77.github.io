import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { GLOBAL_MIN } from "./model";
import {
  LANTERN_R,
  SURVEY_BOX,
  drawSurvey,
  isLitByLanterns,
  sampleReliefHachures,
  toSurveyX,
  toSurveyY,
} from "./draw-survey";

describe("draw-survey", () => {
  it("maps domain coordinates into SURVEY_BOX with GLOBAL_MIN at (1079.4, 705)", () => {
    expect(SURVEY_BOX).toEqual([140, 120, 1360, 900]);
    expect(toSurveyX(-2.5)).toBeCloseTo(140, 6);
    expect(toSurveyX(2.5)).toBeCloseTo(1360, 6);
    expect(toSurveyY(-2.1)).toBeCloseTo(900, 6);
    expect(toSurveyY(2.1)).toBeCloseTo(120, 6);
    expect(toSurveyX(GLOBAL_MIN[0])).toBeCloseTo(1079.4, 2);
    expect(toSurveyY(GLOBAL_MIN[1])).toBeCloseTo(705, 2);
  });

  it("clears fog strictly within LANTERN_R = 90 world units of active lanterns", () => {
    expect(LANTERN_R).toBe(90);
    const lantern: [number, number] = [600, 500];
    expect(isLitByLanterns(600, 500, [lantern])).toBe(true);
    expect(isLitByLanterns(690, 500, [lantern])).toBe(true);
    expect(isLitByLanterns(691, 500, [lantern])).toBe(false);
    expect(isLitByLanterns(600, 500, [])).toBe(false);
  });

  it("cuts denser hachures inside lit lanterns than in fog and stays inside SURVEY_BOX", () => {
    const dark = sampleReliefHachures([]);
    const lit = sampleReliefHachures([[1079.4, 705]]);
    expect(lit.filter((s) => s.lit).length).toBeGreaterThan(0);
    expect(dark.filter((s) => s.lit).length).toBe(0);
    expect(lit.length).toBeGreaterThan(dark.length);
    for (const s of lit) {
      expect(s.x0).toBeGreaterThanOrEqual(SURVEY_BOX[0] - 1);
      expect(s.x0).toBeLessThanOrEqual(SURVEY_BOX[2] + 1);
      expect(s.y0).toBeGreaterThanOrEqual(SURVEY_BOX[1] - 1);
      expect(s.y0).toBeLessThanOrEqual(SURVEY_BOX[3] + 1);
    }
  });

  it("cuts deterministic B.Ink entries for a given lantern set", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawSurvey(a, [[1079.4, 705]]);
    drawSurvey(b, [[1079.4, 705]]);
    expect(a.count()).toBeGreaterThan(20);
    expect(b.count()).toBe(a.count());
  });
});
