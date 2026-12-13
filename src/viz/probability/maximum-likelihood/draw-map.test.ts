// draw-map.test.ts — the furrow map's geometry and buckets, pinned against printer print-mle9.mjs:
// six half-nat rings per day on both fixture days, one closed chain per ring, 21 ink entries in the
// day bucket (6 furrows + 11 ticks + carve), 2 in the handle bucket, and the clearances the card
// accepted. The band maps pin the literals P83's scene copies use — the divergence guard.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { logLikelihood, makeData, mle } from "./model";
import {
  HANDLE_R, MAP_FOOTNOTE, MAP_FOOT_X, MAP_FOOT_SIZE, MAP_FOOT_Y, MAP_INSET, STAR_R,
  bandX, bandY, drawCarvedStar, drawFurrows, drawHandleStar, drawMapFrame, drawTicks,
  furrowChains, furrowLevels, muAtX, sampleGrid, sigmaAtY,
} from "./draw-map";

const clean = makeData(18, 3);               // the plate's fixture: eighteen honest heaps
const dirty = makeData(28, 3, true);         // and the heavy day with the stray sack
const refOf = (xs: readonly number[]) => {
  const best = mle(xs);
  return logLikelihood(xs, best.mu, best.sigma);
};

describe("the frame and the foot", () => {
  it("the inset is trimmed inside the border's hairline", () => {
    expect(MAP_INSET).toEqual([1540, 590, 1840, 870]);
    // borderInk's hairline sits at gap 9 from the border [70, 44, 1850, 1036] — x 1841. The
    // design's right edge (1870) crossed it and left the border entirely; 1840 is one px inside.
    expect(MAP_INSET[2]).toBeLessThanOrEqual(1850 - 9);
  });

  it("the frame cuts as one stroke", () => {
    const ink = new B.Ink();
    drawMapFrame(ink);
    expect(ink.count()).toBe(1);
  });

  it("the footnote sits in the margin strip and speaks plainly", () => {
    expect(MAP_FOOT_X).toBe(1690);           // the frame's centre, (1540 + 1840) / 2
    expect(MAP_FOOT_Y).toBe(850);            // below the band bottom (820), inside the frame (870)
    expect(MAP_FOOT_SIZE).toBe(10);
    expect(MAP_FOOTNOTE).toBe("the spread divides by n, not n − 1");
    expect(MAP_FOOTNOTE).toContain("\u2212"); // U+2212 minus, like P84's axis labels; no Greek
  });
});

describe("the band maps — P83's scene literals, pinned identically", () => {
  it("μ −4…6 spans x 1560…1800 at 24 px per unit", () => {
    expect(bandX(-4)).toBe(1560);
    expect(bandX(6)).toBe(1800);
    expect(bandX(1)).toBe(1680);             // the day-one handle's x — printer
    expect([-4, -2, 0, 2, 4, 6].map(bandX)).toEqual([1560, 1608, 1656, 1704, 1752, 1800]);
  });

  it("σ fine-at-bottom runs down y 820…630", () => {
    expect(bandY(MESHES[0])).toBe(820);      // σ 0.4 — the band bottom
    expect(bandY(MESHES[MESHES.length - 1])).toBe(630); // σ 2.0 — the band top
    expect(bandY(0.7)).toBe(784.375);        // the day-one handle's y — printer, exact double
    expect(bandY(1.0)).toBe(748.75);
    expect(bandY(1.4)).toBe(701.25);
  });

  it("the inverses round-trip", () => {
    expect(muAtX(bandX(1))).toBeCloseTo(1, 12);
    expect(sigmaAtY(bandY(0.7))).toBeCloseTo(0.7, 12);
    expect(sigmaAtY(820)).toBeCloseTo(MESHES[0], 12);
    expect(muAtX(1560)).toBeCloseTo(-4, 12);
  });

  it("the grid is 81 × 64 — the band's 190 px is not divisible by 3", () => {
    const g = sampleGrid(clean);
    expect(g).toHaveLength(64);              // last row at y 819, one px inside the bottom
    expect(g[0]).toHaveLength(81);
  });
});

describe("the window — six half-nat rungs per day, from that day's own best", () => {
  it("the clean day ploughs −23 … −20.5", () => {
    expect(refOf(clean)).toBeCloseTo(-18.8924, 3);   // P87 pins the same ref
    expect(furrowLevels(refOf(clean))).toEqual([-23, -22.5, -22, -21.5, -21, -20.5]);
  });

  it("the dirty day ploughs −43 … −40.5", () => {
    expect(refOf(dirty)).toBeCloseTo(-38.7931, 3);
    expect(furrowLevels(refOf(dirty))).toEqual([-43, -42.5, -42, -41.5, -41, -40.5]);
  });
});

describe("the ploughed field", () => {
  const pointCounts = (xs: readonly number[]) => {
    const g = sampleGrid(xs);
    return furrowLevels(refOf(xs)).map((L) =>
      furrowChains(g, L).chains.reduce((s, c) => s + c.length, 0));
  };

  it("one closed chain per ring, on both days", () => {
    for (const xs of [clean, dirty]) {
      const g = sampleGrid(xs);
      expect(furrowLevels(refOf(xs)).map((L) => furrowChains(g, L).chains.length))
        .toEqual([1, 1, 1, 1, 1, 1]);
    }
  });

  it("the ring point counts are the printer's", () => {
    expect(pointCounts(clean)).toEqual([76, 72, 68, 58, 50, 42]);   // 366 total
    expect(pointCounts(dirty)).toEqual([80, 70, 66, 62, 54, 48]);   // 380 total
  });

  it("every ring stays inside the band", () => {
    for (const xs of [clean, dirty]) {
      const g = sampleGrid(xs);
      for (const L of furrowLevels(refOf(xs))) {
        for (const p of furrowChains(g, L).chains.flat()) {
          expect(p[0]).toBeGreaterThanOrEqual(1560);
          expect(p[0]).toBeLessThanOrEqual(1800);
          expect(p[1]).toBeGreaterThanOrEqual(630);
          expect(p[1]).toBeLessThanOrEqual(820);
        }
      }
    }
  });

  it("the outermost boxes are the printer's", () => {
    const box = (xs: readonly number[]) => {
      const g = sampleGrid(xs);
      const L = furrowLevels(refOf(xs))[0]; // the outermost ring
      const pts = furrowChains(g, L).chains.flat();
      return [
        Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])),
        Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1])),
      ];
    };
    expect(box(clean)).toEqual(
      [expect.closeTo(1669.05, 2), expect.closeTo(1694.13, 2),
       expect.closeTo(722.98, 2), expect.closeTo(812.78, 2)]);
    expect(box(dirty)).toEqual(
      [expect.closeTo(1670.26, 2), expect.closeTo(1695.81, 2),
       expect.closeTo(698.18, 2), expect.closeTo(789.39, 2)]);
  });
});

describe("the buckets", () => {
  const buildField = (xs: readonly number[]) => { // exactly what recutMap builds
    const ink = new B.Ink();
    drawFurrows(ink, xs);
    drawTicks(ink);
    const best = mle(xs);
    drawCarvedStar(ink, bandX(best.mu), bandY(best.sigma));
    return ink;
  };

  it("the day bucket holds 21 entries on both days", () => {
    expect(buildField(clean).count()).toBe(21);   // 6 furrows + 11 ticks + carve (1 outline + 3 hatch)
    expect(buildField(dirty).count()).toBe(21);
  });

  it("the ticks are eleven strokes — six μ below, five σ detents left", () => {
    const ink = new B.Ink();
    drawTicks(ink);
    expect(ink.count()).toBe(11);
  });

  it("the carve is deterministic across rebuilds", () => {
    const a = new B.Ink(); drawCarvedStar(a, 1681.5867, 785.4229);
    const b = new B.Ink(); drawCarvedStar(b, 1681.5867, 785.4229);
    expect(a.count()).toBe(4);                    // 1 outline + 3 hatch lines — printer, 3/3 both days
    expect(b.count()).toBe(a.count());
  });

  it("the handle bucket is exactly two entries at the day-one position", () => {
    const ink = new B.Ink();
    drawHandleStar(ink, bandX(1), bandY(0.7));
    expect(ink.count()).toBe(2);                  // ring + centre dot — printer
  });
});

describe("the stars — positions, clearance and the day-one embrace", () => {
  it("the carve sits where the arithmetic puts it", () => {
    const bc = mle(clean), bd = mle(dirty);
    expect(bandX(bc.mu)).toBeCloseTo(1681.5867, 3);
    expect(bandY(bc.sigma)).toBeCloseTo(785.4229, 3);
    expect(bandX(bd.mu)).toBeCloseTo(1683.0372, 3);
    expect(bandY(bd.sigma)).toBeCloseTo(758.0165, 3);
  });

  it("the innermost ring clears the carve — accepted to a possible ink-edge kiss", () => {
    const nearest = (xs: readonly number[]) => {
      const g = sampleGrid(xs);
      const levels = furrowLevels(refOf(xs));
      const best = mle(xs);
      const sx = bandX(best.mu), sy = bandY(best.sigma);
      let minD = Infinity;
      for (const p of furrowChains(g, levels[levels.length - 1]).chains.flat()) {
        minD = Math.min(minD, Math.hypot(p[0] - sx, p[1] - sy));
      }
      return minD;
    };
    // Printer: 6.862 (clean) / 7.433 (dirty) from the star centre; minus the star's reach 6 →
    // 0.862 / 1.433 centre-to-centreline. With ink half-widths (~0.55 furrow + ~0.6 star outline)
    // a possible ≤ ~0.25 px kiss at the tightest clean-day spot reads as the carved tip touching
    // its first ring — accepted and documented, pinned here so any geometry drift shows up.
    expect(nearest(clean)).toBeCloseTo(6.862, 2);
    expect(nearest(dirty)).toBeCloseTo(7.433, 2);
  });

  it("on day one the carve shows inside the handle ring", () => {
    const bc = mle(clean);
    const gap = Math.hypot(bandX(1) - bandX(bc.mu), bandY(0.7) - bandY(bc.sigma));
    expect(gap + STAR_R).toBeLessThan(HANDLE_R);  // ≈ 7.9 < 9 — printer's 1.9 px gap
  });
});
