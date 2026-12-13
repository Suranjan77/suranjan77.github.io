// draw-slats.test.ts — the slats' arithmetic: the boards sit exactly inside the design's
// chalk region, the leaning quads are exact, the bit strings say whole numbers plainly and
// keep every value finite at the floor, and the gap fill shuts under 2 px and caps at the
// brim. Pure maths — node environment, as P64's and P65's suites. The scene's wiring stays
// pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { GAP_PX_PER_BIT, SLAT_GAP, SLAT_PAID, SLAT_UNAVOIDABLE, drawGallerySlates, drawSlatFrames, formatBits, gapFill, slateBits, slateQuad } from "./draw-slats";

describe("the slats", () => {
  it("the three boards sit inside the chalk region (1380,160)–(1840,560) — even, exact", () => {
    const slats = [SLAT_UNAVOIDABLE, SLAT_GAP, SLAT_PAID];
    for (const s of slats) {
      expect(s[0]).toBeGreaterThanOrEqual(1380);
      expect(s[1]).toBeGreaterThanOrEqual(160);
      expect(s[2]).toBeLessThanOrEqual(1840);
      expect(s[3]).toBeLessThanOrEqual(560);
      expect(s[3] - s[1]).toBe(120); // three even boards
    }
    expect(SLAT_UNAVOIDABLE[3] + 12).toBe(SLAT_GAP[1]); // 12 px gutters
    expect(SLAT_GAP[3] + 12).toBe(SLAT_PAID[1]);
    expect(SLAT_UNAVOIDABLE[1] - 160).toBe(8);          // 8 px margins
    expect(560 - SLAT_PAID[3]).toBe(8);
  });

  it("the leaning slate is a level-based, left-leaning board — exact corners", () => {
    expect(slateQuad(396, 316)).toEqual([[362, 316], [430, 316], [422, 272], [354, 272]]);
  });

  it("bits are said plainly — whole numbers take their word", () => {
    expect(formatBits(0)).toBe("0 bits");
    expect(formatBits(1)).toBe("1 bit");
    expect(formatBits(2)).toBe("2 bits");
    expect(formatBits(2.321928)).toBe("2.32 bits");
    expect(formatBits(0.0058)).toBe("0.01 bits");
  });

  it("a slate reads its share's surprise through the model's log — finite at every floor", () => {
    expect(slateBits(0.5)).toBe("1 bit");       // Q50's wheat
    expect(slateBits(0.25)).toBe("2 bits");
    expect(slateBits(0.2)).toBe("2.32 bits");   // Q_START's barley
    expect(slateBits(0.1)).toBe("3.32 bits");
    expect(slateBits(0.996)).toBe("0.01 bits"); // near-certain: small, never "∞"
  });

  it("the gap fill shuts under 2 px and caps at the brim — exact rects", () => {
    expect(gapFill(SLAT_GAP, 0)).toBeNull();
    expect(gapFill(SLAT_GAP, 0.037)).toBeNull(); // the opening state: shut
    expect(gapFill(SLAT_GAP, 2 / GAP_PX_PER_BIT)).toEqual([[1398, 412], [1822, 412], [1822, 414], [1398, 414]]);
    expect(gapFill(SLAT_GAP, 1)).toEqual([[1398, 390], [1822, 390], [1822, 414], [1398, 414]]);
    const capped = gapFill(SLAT_GAP, 10)!;       // above capacity: the brim of the zone
    expect(capped).toHaveLength(4);
    expect(capped[0][1]).toBe(306);              // 414 − 108 — and the number carries the truth
  });

  it("the boards and the leaning slates cut into the main group — deterministic", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawSlatFrames(a);
    drawGallerySlates(b, [300, 500, 700, 900, 1100], 316);
    expect(a.count()).toBeGreaterThan(100); // three frames + tooth stipple
    expect(b.count()).toBeGreaterThan(50); // ~57–65 expected: 29 candidates × 0.42 pass + outline per quad
    const a2 = new B.Ink();
    drawSlatFrames(a2);
    expect(a2.count()).toBe(a.count()); // seeded stipple — same input, same dots
    expect(a.groups()).toEqual(["main"]);
    expect(b.groups()).toEqual(["main"]);
  });
});
