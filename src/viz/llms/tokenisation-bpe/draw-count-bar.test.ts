import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { countBarMetrics, drawCountBar, type CountBarRect } from "./draw-count-bar";

const BAR: CountBarRect = { x0: 140, x1: 1780, y: 218, height: 22 };

describe("draw-count-bar", () => {
  it("spans full width at 0 merges and shrinks leftwards as sorts merge", () => {
    const full = countBarMetrics(42, 42, BAR);
    const shrunk = countBarMetrics(24, 42, BAR);
    const half = countBarMetrics(20, 42, BAR);

    expect(full.ratio).toBe(1);
    expect(full.fillX).toBe(BAR.x1);
    expect(full.label).toBe("42 sorts");

    expect(shrunk.fillX).toBeLessThan(full.fillX);
    expect(shrunk.label).toBe("24 sorts");
    expect(half.ratio).toBeLessThan(0.5);
  });

  it("cuts bar outline and hatching into B.Ink", () => {
    const ink = new B.Ink();
    const wash = new Wash();
    const m = drawCountBar(ink, wash, 24, 42, BAR);
    expect(m.label).toBe("24 sorts");
    expect(ink.S.length).toBeGreaterThan(10);
  });
});
