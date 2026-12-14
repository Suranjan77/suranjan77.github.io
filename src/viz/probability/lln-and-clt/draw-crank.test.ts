import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CRANK, CRANK_CAPTION, crankAngle, detentLabels, drawCrank } from "./draw-crank";

describe("draw-crank", () => {
  it("matches the dial centre, radius and arc", () => {
    expect([CRANK.cx, CRANK.cy, CRANK.r]).toEqual([1330, 700, 85]);
    expect(CRANK_CAPTION).toBe("1 · 2 · 5 · 30 scoops");
    expect(crankAngle(0)).toBeCloseTo((-3 * Math.PI) / 4, 6);
    expect(crankAngle(1)).toBeCloseTo(-Math.PI / 4, 6);
    expect(crankAngle(2)).toBeCloseTo(Math.PI / 4, 6);
    expect(crankAngle(3)).toBeCloseTo((3 * Math.PI) / 4, 6);
  });

  it("places four detent labels cleanly outside the dial rim", () => {
    const labels = detentLabels();
    expect(labels.map((l) => l.text)).toEqual(["1", "2", "5", "30"]);
    for (const l of labels) {
      expect(Math.hypot(l.x - CRANK.cx, l.y - CRANK.cy)).toBeGreaterThan(CRANK.r);
    }
  });

  it("cuts a fixed number of entries at every crank angle", () => {
    const count = (v: number) => {
      const ink = new B.Ink();
      drawCrank(ink, v);
      return ink.count();
    };
    const c0 = count(0);
    expect(c0).toBe(9); // gear + hub + 4 detent ticks + arm + knob + dot
    expect(count(1.5)).toBe(c0);
    expect(count(3)).toBe(c0);
  });
});
