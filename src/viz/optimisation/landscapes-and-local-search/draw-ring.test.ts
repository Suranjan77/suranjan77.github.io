import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, firstRingHit } from "./model";
import {
  RING_CENTER,
  RING_DASHES,
  RING_RX,
  RING_RY,
  drawGlobalRing,
  isRingStained,
} from "./draw-ring";

describe("draw-ring", () => {
  it("centres the dashed ring on GLOBAL_MIN in survey coordinates", () => {
    expect(RING_CENTER[0]).toBeCloseTo(1079.4, 2);
    expect(RING_CENTER[1]).toBeCloseTo(705, 2);
    expect(RING_RX).toBeCloseTo(109.8, 2);
    expect(RING_RY).toBeCloseTo(83.57, 2);
  });

  it("never stains when no expedition enters the ring, and stains once measure 112 is reached", () => {
    const hit1 = firstRingHit("hill", 1, BUDGET, SCENE_SEED);
    expect(isRingStained(hit1, 1)).toBe(false);

    const hit8 = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(isRingStained(hit8, 0)).toBe(false);
    expect(isRingStained(hit8, 0.5)).toBe(false);
    expect(isRingStained(hit8, 1)).toBe(true);
  });

  it("cuts the base dashed ring when unstained and adds the inner stained ring when entered", () => {
    const hit8 = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    const inkDry = new B.Ink();
    const washDry = new Wash();
    expect(drawGlobalRing(inkDry, washDry, null, 1)).toBe(false);
    expect(inkDry.count()).toBe(RING_DASHES);

    const inkHit = new B.Ink();
    const washHit = new Wash();
    expect(drawGlobalRing(inkHit, washHit, hit8, 1)).toBe(true);
    expect(inkHit.count()).toBeGreaterThan(RING_DASHES);
  });
});
