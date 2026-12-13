import { describe, expect, it } from "vitest";
import { buildControlsInk, hornAngleFor, leverYFor } from "./draw-controls";

describe("draw-controls", () => {
  it("maps momentum w = 0.2..1.2 linearly onto y = 620..420", () => {
    expect(leverYFor(0.2)).toBeCloseTo(620, 6);
    expect(leverYFor(0.72)).toBeCloseTo(516, 6);
    expect(leverYFor(1.2)).toBeCloseTo(420, 6);
  });

  it("maps call horn c2 = 0.5..2.8 linearly onto [-3π/4, 3π/4]", () => {
    expect(hornAngleFor(0.5)).toBeCloseTo((-3 * Math.PI) / 4, 6);
    expect(hornAngleFor(2.8)).toBeCloseTo((3 * Math.PI) / 4, 6);
    expect(hornAngleFor(1.65)).toBeCloseTo(0, 6);
  });

  it("builds a B.Ink for the lever, horn dial and fixed c1 tablet", () => {
    const res = buildControlsInk({
      leverRect: [1510, 420, 1510, 620],
      hornDial: [1680, 520, 64],
      c1Rect: [1580, 640, 1740, 678],
      w: 0.72,
      c2: 1.4,
    });
    expect(res.ink).toBeTruthy();
    expect(res.leverHandleY).toBeCloseTo(516, 6);
  });
});
