import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  LEVER_BOX,
  NOTCH_HILL,
  NOTCH_RANDOM,
  drawModeLever,
  leverTip,
} from "./draw-lever";

describe("draw-lever", () => {
  it("places both notches inside LEVER_BOX and aligns with O4's choice anchors", () => {
    expect(NOTCH_HILL).toEqual([270, 970]);
    expect(NOTCH_RANDOM).toEqual([490, 970]);
    for (const [x, y] of [NOTCH_HILL, NOTCH_RANDOM]) {
      expect(x).toBeGreaterThan(LEVER_BOX[0]);
      expect(x).toBeLessThan(LEVER_BOX[2]);
      expect(y).toBeGreaterThan(LEVER_BOX[1]);
      expect(y).toBeLessThan(LEVER_BOX[3]);
    }
  });

  it("throws the lever tip to the active mode notch", () => {
    expect(leverTip("hill")).toEqual(NOTCH_HILL);
    expect(leverTip("random")).toEqual(NOTCH_RANDOM);
  });

  it("cuts the same deterministic stroke count in both positions", () => {
    const hill = new B.Ink();
    const rnd = new B.Ink();
    drawModeLever(hill, "hill");
    drawModeLever(rnd, "random");
    expect(hill.count()).toBeGreaterThan(4);
    expect(rnd.count()).toBe(hill.count());
  });
});
