import { describe, expect, it } from "vitest";
import { FLATTENED3, I3, INSIDE_OUT3, STRETCH3 } from "./model";
import { BLOCK_CAM, computeBlockPose } from "./draw-block";

describe("draw-block pose math", () => {
  it("keeps fixed camera elevation and shifts yaw linearly with turnDeg", () => {
    const p0 = computeBlockPose(I3, 0, 760 / 520);
    const p30 = computeBlockPose(I3, 30, 760 / 520);
    expect(BLOCK_CAM.elev).toBe(0.4);
    expect(p0.yaw).toBeCloseTo(BLOCK_CAM.baseYaw, 12);
    expect(p30.yaw - p0.yaw).toBeCloseTo((30 * Math.PI) / 180, 12);
    expect(p0.distance).toBeGreaterThan(2);
    expect(p0.inverted).toBe(false);
    expect(p0.det).toBeCloseTo(1, 12);
  });

  it("rests the lowest corner on y = 0 and marks det < 0 as inverted", () => {
    const stretch = computeBlockPose(STRETCH3, 0, 760 / 520);
    const flat = computeBlockPose(FLATTENED3, 0, 760 / 520);
    const inside = computeBlockPose(INSIDE_OUT3, 0, 760 / 520);
    expect(stretch.offset[1]).toBeCloseTo(0, 12);
    expect(stretch.inverted).toBe(false);
    expect(flat.det).toBeCloseTo(0.02, 12);
    expect(flat.inverted).toBe(false);
    expect(inside.det).toBeCloseTo(-2, 12);
    expect(inside.inverted).toBe(true);
  });
});
