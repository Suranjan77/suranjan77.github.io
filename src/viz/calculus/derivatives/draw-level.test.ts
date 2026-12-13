import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CORNER_X, PROFILES } from "./model";
import { LAYOUT } from "./sheet";
import { drawLevel, levelCut } from "./draw-level";

describe("draw-level", () => {
  it("tilts the Y-level vane parallel to the sight line and shrinks the error column with h", () => {
    const wide = levelCut(PROFILES.pass, -0.4, 1.0, LAYOUT.level);
    const tight = levelCut(PROFILES.pass, -0.4, 0.01, LAYOUT.level);
    expect(wide.errorVal).not.toBeNull();
    expect(tight.errorVal).not.toBeNull();
    expect(tight.errorVal!).toBeLessThan(wide.errorVal!);
    // Fill polygon top is lower (larger y) when error is smaller
    expect(tight.fillPoly![0][1]).toBeGreaterThan(wide.fillPoly![0][1]);

    const ink = new B.Ink();
    drawLevel(ink, wide);
    expect(ink.count()).toBeGreaterThan(15);
  });

  it("leaves the error bar empty at the broken-road corner", () => {
    const atCorner = levelCut(PROFILES.broken, CORNER_X, 0.001, LAYOUT.level);
    expect(atCorner.errorVal).toBeNull();
    expect(atCorner.fillPoly).toBeNull();
    expect(atCorner.errorText).toBe("—");
  });
});
