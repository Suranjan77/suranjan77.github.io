import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";
import { RULE, drawURule, supplyCount, yForU } from "./draw-u-rule";

describe("draw-u-rule", () => {
  it("maps u in [0, 1] onto the vertical staff (215, 760) to (215, 150)", () => {
    expect(RULE.x).toBe(215);
    expect(yForU(0)).toBe(760);
    expect(yForU(0.5)).toBe(455);
    expect(yForU(1)).toBe(150);
  });

  it("thins the supply grains from 50 at n = 0 to 25 at n = 1,000 and 0 at n = 2,000", () => {
    expect(supplyCount(0)).toBe(50);
    expect(supplyCount(1000)).toBe(25);
    expect(supplyCount(PILE_N)).toBe(0);
    expect(supplyCount(PILE_N + 500)).toBe(0);
  });

  it("cuts 1 staff + 11 notches + supplyCount(n) grain dots deterministically", () => {
    const emptyFloor = new B.Ink();
    drawURule(emptyFloor, 0);
    expect(emptyFloor.count()).toBe(1 + 11 + 50);

    const halfPoured = new B.Ink();
    drawURule(halfPoured, 1000);
    expect(halfPoured.count()).toBe(1 + 11 + 25);

    const fullPoured = new B.Ink();
    drawURule(fullPoured, PILE_N);
    expect(fullPoured.count()).toBe(1 + 11);
  });
});
