import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";
import { HOPPER, drawGate, drawHopper, gateSpan } from "./draw-hopper-gate";

describe("draw-hopper-gate", () => {
  it("anchors on the design's hopper and gate coordinates", () => {
    expect([HOPPER.x0, HOPPER.y0, HOPPER.x1, HOPPER.y1]).toEqual([300, 120, 560, 260]);
    expect([HOPPER.gateCx, HOPPER.gateCy, HOPPER.gateR]).toEqual([430, 258, 90]);
  });

  it("keeps every gate corner strictly inside the r = 90 hit circle both closed and open", () => {
    const dist = (x: number, y: number) => Math.hypot(x - HOPPER.gateCx, y - HOPPER.gateCy);
    expect(gateSpan(false)).toEqual([385, 475]);
    expect(gateSpan(true)).toEqual([427, 517]);
    for (const held of [false, true]) {
      const [gx0, gx1] = gateSpan(held);
      for (const x of [gx0, gx1]) {
        for (const y of [HOPPER.gateTop, HOPPER.gateBot]) {
          expect(dist(x, y)).toBeLessThan(HOPPER.gateR);
        }
      }
    }
    expect(dist(475, 249)).toBeCloseTo(45.89, 2);
    expect(dist(517, 249)).toBeCloseTo(87.46, 2);
  });

  it("cuts the hatched hopper body and throat collar", () => {
    const ink = new B.Ink();
    drawHopper(ink);
    expect(ink.count()).toBeGreaterThan(5);
  });

  it("cuts 3 gate entries when closed or full, and adds 14 pouring grain dots while held", () => {
    const closed = new B.Ink();
    drawGate(closed, false, 0);
    expect(closed.count()).toBe(3);

    const pouring = new B.Ink();
    drawGate(pouring, true, 500);
    expect(pouring.count()).toBe(3 + 14);

    const heldAtFull = new B.Ink();
    drawGate(heldAtFull, true, PILE_N);
    expect(heldAtFull.count()).toBe(3);
  });
});
