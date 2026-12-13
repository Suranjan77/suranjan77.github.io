import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";
import {
  GLASS,
  drawDiversityGlass,
  sandFillFraction,
  sandLineY,
} from "./draw-glass";

describe("draw-glass", () => {
  it("centres the dish at (1620, 620) and clamps fill fraction to [0, 1]", () => {
    expect(GLASS.cx).toBe(1620);
    expect(GLASS.cy).toBe(620);
    expect(sandFillFraction(0)).toBe(0);
    expect(sandFillFraction(-0.5)).toBe(0);
    expect(sandFillFraction(GLASS.maxDiv)).toBe(1);
    expect(sandFillFraction(3)).toBe(1);
  });

  it("reads near-empty at sigma 0.02, mid at 0.25 and near-full at 0.85", () => {
    const low = evolveGa(POP_SIZE, 8, 0.02, SCENE_SEED).diversity;
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED).diversity;
    const high = evolveGa(POP_SIZE, 8, 0.85, SCENE_SEED).diversity;
    expect(sandFillFraction(low)).toBeLessThan(0.1);
    expect(sandFillFraction(mid)).toBeGreaterThan(0.2);
    expect(sandFillFraction(mid)).toBeLessThan(0.5);
    expect(sandFillFraction(high)).toBeGreaterThan(0.8);
    // Higher fill sits higher (smaller y) in world coordinates
    expect(sandLineY(high)).toBeLessThan(sandLineY(mid));
    expect(sandLineY(mid)).toBeLessThan(sandLineY(low));
  });

  it("cuts more sand hachures when the dish is fuller", () => {
    const empty = new B.Ink();
    const full = new B.Ink();
    drawDiversityGlass(empty, new Wash(), 0.03);
    drawDiversityGlass(full, new Wash(), 1.1);
    expect(full.count()).toBeGreaterThan(empty.count());
  });
});
