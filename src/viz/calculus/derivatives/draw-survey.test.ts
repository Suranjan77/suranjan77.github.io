import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CORNER_X, PROFILES, SUMMIT_X } from "./model";
import { LAYOUT } from "./sheet";
import { drawSurveyGround, drawSurveyStaves, roadPolyline, surveySightCut } from "./draw-survey";

describe("draw-survey", () => {
  it("draws the ground hachures and heavy road profile into a B.Ink without throwing", () => {
    const ink = new B.Ink();
    drawSurveyGround(ink, PROFILES.pass, LAYOUT.survey);
    expect(ink.count()).toBeGreaterThan(30);
    const road = roadPolyline(PROFILES.pass, 100);
    expect(road).toHaveLength(101);
    for (const [wx, wy] of road) {
      expect(wx).toBeGreaterThanOrEqual(LAYOUT.survey[0]);
      expect(wx).toBeLessThanOrEqual(LAYOUT.survey[2]);
      expect(wy).toBeGreaterThanOrEqual(LAYOUT.survey[1]);
      expect(wy).toBeLessThanOrEqual(LAYOUT.survey[3]);
    }
  });

  it("computes sight and true-grade lines inside the survey sheet and omits true line at the corner", () => {
    const cut = surveySightCut(PROFILES.pass, SUMMIT_X, 0.5, LAYOUT.survey);
    expect(cut.sightSeg).not.toBeNull();
    expect(cut.trueSeg).not.toBeNull();
    expect(cut.trianglePoly).toHaveLength(3);
    expect(cut.trueGradeVal).toBeCloseTo(0, 12);

    const ink = new B.Ink();
    drawSurveyStaves(ink, cut);
    expect(ink.count()).toBeGreaterThan(20);

    const cornerCut = surveySightCut(PROFILES.broken, CORNER_X, 0.001, LAYOUT.survey);
    expect(cornerCut.trueGradeVal).toBeNull();
    expect(cornerCut.trueSeg).toBeNull();
    expect(cornerCut.sightSeg).not.toBeNull();
  });
});
