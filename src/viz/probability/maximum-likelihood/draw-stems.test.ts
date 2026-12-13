// draw-stems.test.ts — the stems' geometry, pinned against the fixture and the clearances:
// absolute chance at K = 500 px per unit density, exact anchors off P84's exports, the mesh
// trade-off performed at both ends, and the no-pierce bound proved against the belly.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { makeData } from "./model";
import { CROWN_Y, SACK_BASE_Y, STEM_K, STEM_W, drawStem, hungSigma, stemLength } from "./draw-stems";

const xs = makeData(18, 3); // the plate's fixture: eighteen honest heaps

describe("the stems", () => {
  it("the anchors are exact integers off P84's exports", () => {
    expect(CROWN_Y).toBe(872);         // AXIS_TOP − MOUND.h — every crown
    expect(SACK_BASE_Y).toBe(772);     // the called sack's mouth-ellipse top (900 − 121 − 7)
    expect(STEM_K).toBe(500);
    expect(STEM_W).toBe(0.9);
  });

  it("a rod's length is its heap's chance under the sieve — K px per unit density", () => {
    expect(stemLength(1, 1, 0.7)).toBeCloseTo(284.96, 2);      // the peak itself at μ = 1
    expect(stemLength(xs[5], 1, 0.7)).toBeCloseTo(283.54, 2);  // the heap at 1.07 — tallest of the day
    expect(stemLength(xs[8], 1, 0.7)).toBeCloseTo(59.34, 2);   // the tail stub at −0.24 — readable
    expect(stemLength(xs[10], 1, 0.7)).toBeCloseTo(57.86, 2);  // and at 2.25 — step 1's check stands
    expect(stemLength(4.6, 1, 0.7)).toBeLessThan(0.01);        // the stray sack: no chance, no rod
  });

  it("the mesh trade-off performs — fine shrinks the tails to nothing, coarse flattens all", () => {
    expect(stemLength(xs[5], 1, 0.4)).toBeCloseTo(491.1, 1);   // near-reach of the belly (clearance 500.45)
    const fine = xs.map((v) => stemLength(v, 1, 0.4));
    expect(fine.filter((l) => l < 5)).toHaveLength(2);         // −0.24 → 4.08, 2.25 → 3.78: they vanish
    expect(stemLength(-0.12, 1, 0.4)).toBeCloseTo(9.89, 2);    // the third tail — a hair, still drawn
    const coarse = xs.map((v) => stemLength(v, 1, 2.0));
    expect(Math.min(...coarse)).toBeCloseTo(82.04, 2);         // every stub at least this tall…
    expect(Math.max(...coarse)).toBeCloseTo(99.67, 2);         // …and nothing taller — a flat forest
    expect(Math.max(...coarse) - Math.min(...coarse)).toBeLessThan(18);       // the spread collapses
    expect(Math.max(...coarse)).toBeLessThan(stemLength(xs[5], 1, 0.7));      // thinner than the day's tall rod
  });

  it("no rod can pierce the sieve — the bound beats the belly's shallowest clearance", () => {
    // the densest rod any setting can draw: K · peak(σmin) = 500 / (0.4·√2π)
    const bound = STEM_K / (MESHES[0] * Math.sqrt(2 * Math.PI));
    expect(bound).toBeCloseTo(498.68, 2);
    expect(bound).toBeLessThan(500); // the belly's shallowest clearance under its footprint
    const extra = makeData(28, 3, true).slice(18, 28); // the ten heaps the lever adds (P84)
    let worst = 0;
    for (const v of [...xs, ...extra, 4.6]) {
      for (const s of MESHES) worst = Math.max(worst, stemLength(v, 1, s));
    }
    expect(worst).toBeCloseTo(496.19, 2); // the extra heap at 1.04, under the bowl at the finest mesh
    expect(worst).toBeLessThan(500);
  });

  it("hungSigma takes the nearest detent — ties keep the finer mesh, like the lattice", () => {
    expect(hungSigma(0.4)).toBe(0.4);
    expect(hungSigma(0.55)).toBe(0.4); // tie between 0.4 and 0.7
    expect(hungSigma(0.6)).toBe(0.7);
    expect(hungSigma(1.2)).toBe(1.0);  // tie between 1.0 and 1.4
    expect(hungSigma(2.0)).toBe(2.0);
    expect(MESHES.map(hungSigma)).toEqual(MESHES); // each detent hangs itself
  });

  it("a rod is one stroke from its anchor upward; a zero chance draws nothing", () => {
    const ink = new B.Ink();
    drawStem(ink, 960.5, CROWN_Y, 283.5);
    expect(ink.count()).toBe(1); // stroke — exactly one entry, drawn whole never grown
    expect(ink.groups()).toEqual(["main"]);
    drawStem(ink, 960.5, CROWN_Y, 0);  // no chance — no rod
    drawStem(ink, 960.5, CROWN_Y, -3); // and nothing negative
    expect(ink.count()).toBe(1);
  });
});
