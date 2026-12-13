import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  WHEEL,
  drawScatterWheel,
  jitterRadius,
  wheelAngle,
} from "./draw-wheel";

describe("draw-wheel", () => {
  it("maps sigma extremes 0.02 and 0.85 to the exact dial arc ends", () => {
    expect(wheelAngle(WHEEL.min)).toBeCloseTo(WHEEL.from, 6);
    expect(wheelAngle(WHEEL.max)).toBeCloseTo(WHEEL.to, 6);
    expect(wheelAngle(0.25)).toBeGreaterThan(WHEEL.from);
    expect(wheelAngle(0.25)).toBeLessThan(WHEEL.to);
  });

  it("scales hatchling pin jitter strictly with sigma", () => {
    expect(jitterRadius(0.02)).toBeCloseTo(2, 4);
    expect(jitterRadius(0.85)).toBeCloseTo(22, 4);
    expect(jitterRadius(0.25)).toBeGreaterThan(jitterRadius(0.02));
    expect(jitterRadius(0.25)).toBeLessThan(jitterRadius(0.85));
  });

  it("cuts deterministic wheel and jitter entries", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawScatterWheel(a, 0.25);
    drawScatterWheel(b, 0.25);
    expect(a.count()).toBeGreaterThan(10);
    expect(b.count()).toBe(a.count());
  });
});
