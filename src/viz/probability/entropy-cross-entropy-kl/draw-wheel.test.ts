/**
 * draw-wheel — the transfer wheel's picture and its frozen anchor: chute corners exactly on
 * the handle's circle, mouth clear of label and caption, brass a shade under the sacks'
 * cloth, and the whole picture's cut count. Pure: no canvas, no DOM, no clock.
 */
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CLOTH } from "./draw-granary";
import {
  BRASS, CHUTE_MOUTH_Y, CHUTE_TOP_Y, FACE_R, LABEL_POS,
  RIM_INNER, RIM_OUTER, SPOKES, WHEEL_C, WHEEL_R, chuteWalls, drawWheel,
} from "./draw-wheel";

describe("draw-wheel", () => {
  it("anchors to the layout's frozen wheel entry: centre (1500, 760), radius 80", () => {
    // LAYOUT.wheel = [1500, 760, 80] (p63). The picture and the layout are pinned together —
    // if either drifts, this test fails before the plate can show it.
    expect(WHEEL_C).toEqual([1500, 760]);
    expect(WHEEL_R).toBe(80);
    expect(RIM_OUTER).toBeGreaterThan(WHEEL_R); // the rim band straddles the handle's circle
    expect(RIM_INNER).toBeLessThan(WHEEL_R);
    expect(FACE_R).toBeLessThan(RIM_INNER);     // the brass disc tucks inside the inner rim
  });

  it("the chute hangs from the rim and its mouth clears label and caption", () => {
    const [left, right] = chuteWalls();
    for (const wall of [left, right]) {
      const [x, y] = wall[0];
      expect(y).toBe(CHUTE_TOP_Y);
      // the corner lands ON the handle's circle: (x − cx)² + (y − cy)² = r²
      expect(Math.hypot(x - WHEEL_C[0], y - WHEEL_C[1])).toBeCloseTo(WHEEL_R, 9);
    }
    expect(left[0][0]).toBeLessThan(right[0][0]); // the left wall is on the left …
    expect(left[1][0]).toBeLessThan(right[1][0]); // … and flares outward below
    expect(CHUTE_MOUTH_Y).toBeGreaterThan(CHUTE_TOP_Y);  // the chute runs downward
    expect(LABEL_POS[1]).toBeGreaterThan(CHUTE_MOUTH_Y); // the label sits under the mouth
    expect(LABEL_POS[1]).toBeLessThan(1000);             // the caption's top is 1000 (p63)
  });

  it("brass is a shade under the sacks' straw cloth — the two never read alike", () => {
    expect(BRASS).not.toBe(CLOTH);
  });

  it("cuts the whole picture in order: chute, rims, spokes, hub, axle — twelve entries", () => {
    const ink = new B.Ink();
    drawWheel(ink);
    // Two chute walls, two rim outlines, six spokes, the hub outline and the axle dot (dots
    // count — add() takes them like any stroke). Nothing else: the brass face is the scene's
    // Wash, and the grip rides the spring on canvas.
    expect(ink.count()).toBe(2 + 2 + SPOKES + 1 + 1);
  });
});
