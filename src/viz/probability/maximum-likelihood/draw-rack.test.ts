// draw-rack.test.ts — the rack picture's geometry, pinned against the design and the
// clearances: timber is exact strokes, the bowl clears the moved balance even at μ = 6, the
// lattice jumps between the five detents' spacings, the spare column stays inside the board and
// clear of the kit's dial mark. The scene's wiring stays pinned by Scene.test.tsx; the
// composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import {
  BEAM, BELLY, BOARD, CARRIAGE, LEG_BOTTOM_Y, LEG_XS, RAIL, SPARE, WEFT_YS,
  bellyCurve, bellyY, carriageBody, drawFrame, drawRack, nearestMeshIndex,
  rimLowerY, sieveRim, sieveSilhouette, spareCenter, spareStrandXs, strandSpacing, strandXs,
  weftHalfWidth,
} from "./draw-rack";

describe("the sieve rack", () => {
  it("timber is exact strokes — beam, legs to the floor, rail across the axis width", () => {
    expect(BEAM).toEqual([[240, 150], [1660, 150]]);
    expect(LEG_XS).toEqual([240, 1660]);
    expect(LEG_BOTTOM_Y).toBe(900); // stands on the axis band's top line
    expect(RAIL).toEqual([[200, 300], [1700, 300]]); // shares one scale with the heaps
    expect(BOARD).toEqual([[1380, 160], [1660, 160], [1660, 290], [1380, 290]]);
    const ink = new B.Ink();
    drawFrame(ink);
    expect(ink.count()).toBe(5); // four strokes + the board outline — exact entries
    expect(ink.groups()).toEqual(["main"]);
    // clearances: the right leg clears the balance's left edge by 30; the legs clear the
    // lever plate (y ≥ 980) by 80.
    expect(1660).toBeLessThan(1690);
    expect(LEG_BOTTOM_Y).toBeLessThan(980);
  });

  it("the carriage straddles the rail and hooks down to the rim — exact at the default μ", () => {
    expect(CARRIAGE).toEqual({ hw: 26, top: 288, bottom: 312, hookToY: 323 });
    expect(carriageBody(950)).toEqual([[924, 288], [976, 288], [976, 312], [924, 312]]);
    // xForMu(START.mu = 1) = 950 — mid-rail; the hook runs 312 → 323, under taper 3
  });

  it("the bowl clears the moved balance even at μ = 6", () => {
    expect(BELLY).toEqual({ rimY: 332, a: 70, ry: 9, b: 40 });
    const rim = sieveRim(950); // n = 64, k = 0 at [cx + a, rimY], k = 16 below the centre-line
    expect(rim).toHaveLength(64);
    expect(rim[0]).toEqual([1020, 332]);
    expect(rim[16]).toEqual([950, 341]);
    const belly = bellyCurve(950);
    expect(belly).toHaveLength(15); // cx − 70 … cx + 70 in steps of 10
    expect(belly[0]).toEqual([880, 332]);
    expect(belly[7]).toEqual([950, 372]); // the bottom — 8 px under the balance's top (380)
    expect(belly[14]).toEqual([1020, 332]);
    // at the travel's right end the rim reaches 1770 but stays above 380:
    expect(1700 + BELLY.a).toBeLessThanOrEqual(1850); // border right
    expect(bellyY(1700, 1700)).toBe(372);              // < 380, the balance's top edge
    // at the left end the rim reaches 130 — inside the border's 70:
    expect(200 - BELLY.a).toBeGreaterThan(70);
  });

  it("the belly formulas land on the printer's precision", () => {
    expect(bellyY(950, 955)).toBeCloseTo(371.9, 1);   // 332 + 40·√(1 − (5/70)²)
    expect(rimLowerY(950, 950)).toBeCloseTo(341, 6);  // 332 + 9 — the rim's lower edge
    expect(rimLowerY(950, 880)).toBe(332);            // at the rim's ends it meets the centre-line
    expect(weftHalfWidth(348)).toBeCloseTo(64.156, 2); // 70·√(1 − (16/40)²) = 64.1560…
    expect(weftHalfWidth(358)).toBeCloseTo(53.195, 2); // 70·√(1 − (26/40)²) = 53.1954…
    expect(WEFT_YS).toEqual([348, 358]);
  });

  it("the lattice jumps between the five detents — ties keep the finer mesh", () => {
    expect(nearestMeshIndex(0.4)).toBe(0);
    expect(nearestMeshIndex(0.55)).toBe(0); // tie (0.4 vs 0.7) — the finer wins
    expect(nearestMeshIndex(0.6)).toBe(1);
    expect(nearestMeshIndex(1.2)).toBe(2);  // tie (1.0 vs 1.4)
    expect(nearestMeshIndex(1.3)).toBe(3);
    expect(nearestMeshIndex(2.0)).toBe(4);
    expect(MESHES.map(strandSpacing)).toEqual([13.2, 17.1, 21, 26.2, 34]);
    // strand counts across the detents at the default carriage — coarse visibly coarsens:
    const counts = MESHES.map((s) => strandXs(950, strandSpacing(s)).length);
    expect(counts).toEqual([11, 7, 7, 5, 3]);
    const xs = strandXs(950, 17.1); // the default mesh — symmetric about the carriage
    expect(xs).toHaveLength(7);
    expect(xs[0]).toBeCloseTo(898.7, 1);
    expect(xs[3]).toBe(950);
    expect(xs[6]).toBeCloseTo(1001.3, 1);
  });

  it("the spare column sits inside the board and clears the kit's dial mark", () => {
    expect(SPARE).toEqual({ x: 1428, r: 10, y0: 176, dy: 26 });
    const centres = [0, 1, 2, 3, 4].map(spareCenter);
    expect(centres).toEqual([[1428, 176], [1428, 202], [1428, 228], [1428, 254], [1428, 280]]);
    expect(SPARE.y0 - SPARE.r).toBeGreaterThan(160);   // top disc clears the board's head by 6
    expect(SPARE.y0 + 4 * SPARE.dy + SPARE.r).toBe(290); // bottom disc sits exactly on the foot
    expect(SPARE.x + SPARE.r).toBeLessThan(1500);      // wheel circle's left edge (1560 − 60)
    expect(SPARE.x - SPARE.r).toBeGreaterThan(1380);   // inside the board's left edge
    // each disc shows its own coarseness — five strands at the finest, three at the coarsest:
    expect([0, 1, 2, 3, 4].map(spareStrandXs).map((xs) => xs.length)).toEqual([5, 3, 3, 3, 3]);
  });

  it("the silhouette closes over the rim's top — the wash region is one polygon", () => {
    const sil = sieveSilhouette(950);
    expect(sil).toHaveLength(47); // belly 15 + rim upper half 32 (k 32…63 reversed)
    expect(sil[0]).toEqual([880, 332]);          // belly's left end
    expect(Math.max(...sil.map((p) => p[1]))).toBe(372); // the belly's bottom
    expect(Math.max(...sil.map((p) => p[0]))).toBe(1020);
    expect(sil.every(([x, y]) => x >= 880 && x <= 1020 && y >= 323 && y <= 372)).toBe(true);
  });

  it("the whole rack draws deterministic grain in the main group", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawRack(a, 950, MESHES[1]);
    drawRack(b, 950, MESHES[1]);
    expect(a.count()).toBe(b.count()); // stipple is seeded — same input, same dots
    // fixed strokes: frame 5 + spares (5 outlines, 17 strands, 5 wefts) 27 + carriage 2 +
    // sieve 11 = 45; the active disc's stipple adds ~7 within bounds:
    expect(a.count()).toBeGreaterThan(45);
    expect(a.count()).toBeLessThan(60);
    expect(a.groups()).toEqual(["main"]);
    const extreme = new B.Ink();
    drawRack(extreme, 1700, MESHES[4]); // coarsest mesh at the rail's right end — 3 strands
    expect(extreme.count()).toBeGreaterThan(38);
    expect(extreme.count()).toBeLessThan(60);
  });
});
