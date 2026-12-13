import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { DEFAULT_SEED, distributions, drawGrains } from "./model";
import { BOARD, drawGrainPaths, drawRampBoard, uToBoard, xToBoard } from "./draw-ramp-board";

describe("draw-ramp-board", () => {
  it("maps WINDOW [-4, 4] and u [0, 1] onto (560, 330)–(1500, 700)", () => {
    expect(xToBoard(-4)).toBe(560);
    expect(xToBoard(0)).toBe(1030);
    expect(xToBoard(4)).toBe(1500);
    expect(uToBoard(0)).toBe(700);
    expect(uToBoard(1)).toBe(330);
  });

  it("cuts the hatched ramp board and underside lip for all three boards", () => {
    for (const d of [distributions.normal, distributions.exponential, distributions.bimodal]) {
      const ink = new B.Ink();
      drawRampBoard(ink, d);
      expect(ink.count()).toBeGreaterThan(10);
    }
  });

  it("cuts 0 grain paths at n = 0 and up to 2 strokes per grain for the last 12 grains", () => {
    const grains = drawGrains(distributions.normal, 50, DEFAULT_SEED);
    const empty = new B.Ink();
    drawGrainPaths(empty, grains, 0);
    expect(empty.count()).toBe(0);

    const active = new B.Ink();
    drawGrainPaths(active, grains, 50);
    expect(active.count()).toBe(2 * BOARD.lastPaths);
  });
});
