import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BENCH, drawBenchBase, drawTurnHead, railHandlePoint } from "./draw-bench";

describe("draw-bench", () => {
  it("pins the bench bounds and swan-neck head to the design coordinates", () => {
    expect([BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1]).toEqual([200, 640, 1180, 915]);
    expect([BENCH.headX, BENCH.headY]).toEqual([640, 560]);
    expect(railHandlePoint(0)).toEqual([640, 890]);
    expect(railHandlePoint(-50)[0]).toBeCloseTo(640 - 330 * Math.sin((50 * Math.PI) / 180), 1);
    expect(railHandlePoint(50)[0]).toBeCloseTo(640 + 330 * Math.sin((50 * Math.PI) / 180), 1);
    // Clamps beyond ±50°
    expect(railHandlePoint(90)).toEqual(railHandlePoint(50));
    expect(railHandlePoint(-90)).toEqual(railHandlePoint(-50));
  });

  it("cuts the static timber bench and moving turn head with deterministic stroke counts", () => {
    const base = new B.Ink();
    drawBenchBase(base);
    expect(base.count()).toBeGreaterThan(20);

    const h0 = new B.Ink();
    const h30 = new B.Ink();
    drawTurnHead(h0, 0);
    drawTurnHead(h30, 30);
    expect(h0.count()).toBeGreaterThanOrEqual(4);
    expect(h30.count()).toBe(h0.count());
  });
});
