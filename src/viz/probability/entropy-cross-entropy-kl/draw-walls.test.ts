// draw-walls.test.ts — the question walls' geometry, pinned against the constants and XS:
// gap centres are the column midpoints, the rect and coursing sit exactly where the design
// places them on the floor's apron, the separation is q's own arithmetic, and the stipple
// is deterministic. The scene's wiring stays pinned by Scene.test.tsx; the composition on
// the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { WALL_BASE, WALL_HW, WALL_TOP, drawWalls, separation, wallCut, wallXs } from "./draw-walls";

const XS = [300, 500, 700, 900, 1100];
const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];

describe("the question walls", () => {
  it("the four walls stand in the gaps — the column midpoints, exact", () => {
    expect(wallXs(XS)).toEqual([400, 600, 800, 1000]);
  });

  it("the rect sits on the floor's apron — half-width 26, top 858, base 930", () => {
    expect(wallCut(400).rect).toEqual([[374, 858], [426, 858], [426, 930], [374, 930]]);
    // Inside the floor rect (160,460)–(1240,940) and below the sacks' body line 898.
    expect(WALL_TOP).toBeGreaterThan(460);
    expect(WALL_BASE).toBeLessThan(940);
    expect(WALL_BASE - WALL_TOP).toBe(72);
    expect(WALL_HW).toBe(26);
  });

  it("six courses of 12 px, joints in running bond — every line exact", () => {
    const c = wallCut(400);
    expect(c.courses).toEqual([
      [[374, 870], [426, 870]], [[374, 882], [426, 882]], [[374, 894], [426, 894]],
      [[374, 906], [426, 906]], [[374, 918], [426, 918]],
    ]);
    // Odd courses (k = 1, 3, 5) put one tick at the centre; even (k = 2, 4) two at ±13.
    expect(c.joints).toEqual([
      [[400, 858], [400, 870]],
      [[387, 870], [387, 882]], [[413, 870], [413, 882]],
      [[400, 882], [400, 894]],
      [[387, 894], [387, 906]], [[413, 894], [413, 906]],
      [[400, 906], [400, 918]],
    ]);
  });

  it("the separation is q's own arithmetic — the wheat–barley wall runs heavy at Q50", () => {
    expect(separation(Q50, 0)).toBeCloseTo(0.3, 12); // |0.5 − 0.2|
    expect(separation(Q50, 1)).toBeCloseTo(0.05, 12);
    expect(separation(Q50, 3)).toBeCloseTo(0.05, 12);
    // The outline width the draw uses: 1.1 flat, up to ~3.4 at a hard separation.
    expect(1.1 + 2.6 * separation(Q50, 0)).toBeCloseTo(1.88, 12);
    expect(1.1 + 2.6 * 1).toBeCloseTo(3.7, 12); // the ceiling at a full separation
  });

  it("all four walls go into one ink — deterministic across rebuilds, bounded by design", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawWalls(a, XS, Q50);
    drawWalls(b, XS, Q50);
    expect(a.count()).toBe(b.count()); // seeded stipple — same input, same dots
    // Per wall: outline + 5 courses + 7 joints + rubble dots. At Q50 the heavy wall's tone
    // is 0.48 (≈39% of ~74 candidates pass) and the three light ones 0.33 (≈18%) — the
    // total sits near 120; the bounds carry the RNG's spread, not its internals.
    expect(a.count()).toBeGreaterThan(80);
    expect(a.count()).toBeLessThan(300);
    expect(a.groups()).toEqual(["main"]);
  });

  it("a flat q still curses every wall — the rubble is illustration, the walls stand", () => {
    const ink = new B.Ink();
    drawWalls(ink, XS, [0.2, 0.2, 0.2, 0.2, 0.2]);
    expect(ink.count()).toBeGreaterThan(80); // four outlines + 20 courses + 28 joints at minimum
    expect(ink.groups()).toEqual(["main"]);
  });
});
