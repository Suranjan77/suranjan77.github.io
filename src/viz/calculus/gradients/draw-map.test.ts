// draw-map.test.ts — the hill country's shape, pinned against the model itself: every mark
// falls downhill at its weight, the grid is complete to the seed, the contours are one fine
// line per loop inside the sheet, and the benchmarks stand on the model's critical points.
// The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CONTOUR_STEP, SUMMIT, PIT, benchTriangle, drawBenchmarks, drawContours, drawHachures, hachures } from "./draw-map";
import { WINDOW, contourLevels, grad } from "./model";
import { toSheet } from "./sheet";

/** The engine is JS with no type declarations; the test reads the stroke store the way
 *  Ink.build itself does — points, widths and bounding boxes exactly as they were added. */
type StoredStroke = { xy: Float32Array; ws: Float32Array; n: number; bb: number[]; g: string };
const strokesOf = (ink: B.Ink): StoredStroke[] => (ink as unknown as { S: StoredStroke[] }).S;

// The seed grid, regenerated here exactly as draw-map pins it: 45 columns by 30 rows.
const seeds = (): { x: number; y: number; i: number; j: number }[] => {
  const out = [];
  for (let i = 0; i <= 44; i++) {
    const x = WINDOW.x0 + (WINDOW.x1 - WINDOW.x0) * (i / 44);
    for (let j = 0; j <= 29; j++) {
      out.push({ x, y: WINDOW.y0 + (WINDOW.y1 - WINDOW.y0) * (j / 29), i, j });
    }
  }
  return out;
};

describe("the hill country", () => {
  it("every mark falls downhill and weighs with the steepness", () => {
    const marks = hachures();
    for (const h of marks) {
      const g = grad(h.p.x, h.p.y);
      const m = Math.hypot(g[0], g[1]);
      expect(m).toBeGreaterThan(0.5); // open country carries no mark at all
      const ux = -g[0] / m, uy = -g[1] / m; // the unit fall line, −∇f
      const dx = h.q.x - h.p.x, dy = h.q.y - h.p.y;
      expect(Math.abs(ux * dy - uy * dx)).toBeLessThanOrEqual(1e-9); // collinear: clipping only shortens
      expect(dx * ux + dy * uy).toBeGreaterThanOrEqual(0); // and forward, never back
      const len = Math.hypot(dx, dy);
      expect(len).toBeLessThanOrEqual(0.09 + 1e-9); // MARK_LEN, never longer
      expect(len).toBeGreaterThanOrEqual(0.3 * 0.09 - 1e-9); // or skipped outright
      expect(h.w).toBeCloseTo(0.3 + 1.3 * Math.min(m / 4, 1), 12); // the weight formula, exactly
      for (const p of [h.p, h.q]) {
        expect(p.x).toBeGreaterThanOrEqual(WINDOW.x0 - 1e-9);
        expect(p.x).toBeLessThanOrEqual(WINDOW.x1 + 1e-9);
        expect(p.y).toBeGreaterThanOrEqual(WINDOW.y0 - 1e-9);
        expect(p.y).toBeLessThanOrEqual(WINDOW.y1 + 1e-9);
      }
    }
  });

  it("the grid is complete: every steep-enough seed off the runoff edges carries a mark", () => {
    const marks = hachures();
    expect(marks).toHaveLength(1268); // 1,350 seeds − 8 open-country − 74 edge run-offs (45 south + 30 east − 1 corner)
    const has = new Set(marks.map(h => `${h.p.x},${h.p.y}`));
    let expected = 0;
    for (const s of seeds()) {
      const g = grad(s.x, s.y);
      const m = Math.hypot(g[0], g[1]);
      // The east column (i = 44) has its fall line pointing off-sheet at every row, and the
      // south row (j = 0) likewise — those seeds' marks never begin. Everything else steep
      // enough keeps a full mark: the grid is 0.1 apart and the mark is 0.09 long, so an
      // interior seed can never reach an edge.
      const kept = m > 0.5 && s.i !== 44 && s.j !== 0;
      if (kept) expected++;
      expect(has.has(`${s.x},${s.y}`)).toBe(kept);
    }
    expect(expected).toBe(1268);
  });

  it("contours are cut as one fine line per loop, inside the sheet", () => {
    const levels = contourLevels(CONTOUR_STEP);
    expect(levels.map(lv => lv.height)).toEqual([-3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    const ink = new B.Ink();
    drawContours(ink, levels);
    expect(ink.groups()).toEqual(["contour"]);
    const loops = levels.flatMap(lv => lv.loops).filter(l => l.length >= 2).length;
    expect(ink.count("contour")).toBe(loops);
    const s = 710 / 2.9; // the sheet's own scale: the window's sheet rect is 680 ± 2.2·s by 150..860
    for (const st of strokesOf(ink)) {
      // 0.01 of slack: the store keeps points as float32, ≈ 1e-4 px at this size
      expect(st.bb[0]).toBeGreaterThanOrEqual(680 - 2.2 * s - 0.01);
      expect(st.bb[2]).toBeLessThanOrEqual(680 + 2.2 * s + 0.01);
      expect(st.bb[1]).toBeGreaterThanOrEqual(150 - 0.01);
      expect(st.bb[3]).toBeLessThanOrEqual(860 + 0.01);
    }
  });

  it("the benchmarks stand on the summit and the pit", () => {
    expect(SUMMIT).toEqual({ x: 1, y: -1 });
    expect(PIT).toEqual({ x: -1, y: 1 });
    // The glyph's shape, pinned in double precision before the engine resamples it.
    const [sx, sy] = toSheet(SUMMIT), [px, py] = toSheet(PIT); // (924.83, 749.83) and (435.17, 260.17)
    expect(benchTriangle(SUMMIT)).toEqual([
      [expect.closeTo(sx, 9), expect.closeTo(sy - 7, 9)],
      [expect.closeTo(sx - 6, 9), expect.closeTo(sy + 5, 9)],
      [expect.closeTo(sx + 6, 9), expect.closeTo(sy + 5, 9)],
    ]);
    expect(benchTriangle(PIT)).toEqual([
      [expect.closeTo(px, 9), expect.closeTo(py - 7, 9)],
      [expect.closeTo(px - 6, 9), expect.closeTo(py + 5, 9)],
      [expect.closeTo(px + 6, 9), expect.closeTo(py + 5, 9)],
    ]);
    const ink = new B.Ink();
    drawBenchmarks(ink);
    expect(ink.groups()).toEqual(["bench"]);
    expect(ink.count("bench")).toBe(4); // a triangle and its dot at each benchmark
    const all = strokesOf(ink);
    const dots = all.filter(st => st.n === 2); // the stub: two points, no resampling, width 2r = 3.2
    expect(dots).toHaveLength(2);
    for (const d of dots) expect(d.ws[0]).toBeCloseTo(3.2, 6);
    // Float32 storage keeps ≈ 1e-4 px; three decimals is exact to the store.
    const centres = dots.map(st => [(st.xy[0] + st.xy[2]) / 2, st.xy[1]]);
    expect(centres).toContainEqual([expect.closeTo(px, 3), expect.closeTo(py, 3)]);
    expect(centres).toContainEqual([expect.closeTo(sx, 3), expect.closeTo(sy, 3)]);
    const tris = all.filter(st => st.n > 2); // resampled outlines: far more than two points each
    expect(tris).toHaveLength(2);
  });

  it("one ink carries the three groups in the order the scene cuts them", () => {
    const ink = new B.Ink();
    drawHachures(ink);
    drawContours(ink, contourLevels(CONTOUR_STEP));
    drawBenchmarks(ink);
    expect(ink.groups()).toEqual(["hill", "contour", "bench"]); // first-add order: the scene's call order
    expect(ink.count("hill")).toBe(1268);
    expect(ink.count("bench")).toBe(4);
  });
});
