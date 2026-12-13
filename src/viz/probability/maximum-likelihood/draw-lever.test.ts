// draw-lever.test.ts — the lever plate's geometry and pick rule, pinned against the printer and
// P83's wiring: the trimmed plate inside the border hairlines, stations and pick inside the
// plate, engraved labels clear of the pick ring, six ink entries whatever the choice.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { LEVER, LEVER_LABELS, drawLever, stationFor } from "./draw-lever";

describe("the lever", () => {
  it("sits where P83 wired the lever — plate [240, 980, 620, 1026], stations [330, 1010] and [530, 1010]", () => {
    expect(LEVER.frame).toEqual([240, 980, 620, 1026]);
    expect(LEVER.heaps).toEqual([330, 1010]);
    expect(LEVER.sack).toEqual([530, 1010]);
    expect(LEVER_LABELS.heaps).toBe("the day's heaps");
    expect(LEVER_LABELS.sack).toBe("the heaps and the stray sack");
  });

  it("the trimmed plate lives inside the border hairlines", () => {
    // P83's LAYOUT.border [70, 44, 1850, 1036] with borderInk's default gap of 9 gives the
    // hairline [79, 53, 1841, 1027] (printer). The design's bottom 1040 crossed BOTH border
    // lines; 1026 sits one pixel inside the hairline — P88's map trim convention.
    const [x0, y0, x1, y1] = LEVER.frame;
    expect(x0 - 79).toBe(161);
    expect(y0 - 53).toBe(927);
    expect(1841 - x1).toBe(1221);
    expect(1027 - y1).toBe(1);
  });

  it("stations, pick and labels stay inside the plate", () => {
    const bottom = LEVER.frame[3]; // 1026
    for (const s of [LEVER.heaps, LEVER.sack]) {
      expect(s[1] - LEVER.stationR).toBe(1006);           // station circles: inside
      expect(s[1] + LEVER.stationR).toBe(1014);
      expect(s[1] - LEVER.ringR).toBe(1001);              // pick ring: inside
      expect(s[1] + LEVER.ringR).toBeLessThan(bottom);    // 1019 < 1026
    }
    // Engraved labels (printer's heuristics: cap height ~0.75 em, descender ~0.25 em) — glyph
    // tops below the plate top edge, descenders clear of the pick ring's top edge.
    expect(LEVER.labelY - 0.75 * LEVER.labelSize).toBeGreaterThan(980);  // 986.5 > 980
    expect(LEVER.labelY + 0.25 * LEVER.labelSize).toBeLessThan(1001);    // 996.5 < 1001
  });

  it("six ink entries whatever the choice — deterministic rebuilds", () => {
    const count = (id: string) => {
      const ink = new B.Ink();
      drawLever(ink, id);
      return ink.count();
    };
    expect(count("heaps")).toBe(6); // plate, rail, two stations, pick ring, pick dot
    expect(count("sack")).toBe(6);  // the same six on the other station
    const a = new B.Ink(), b = new B.Ink();
    drawLever(a, "sack");
    drawLever(b, "sack");
    expect(b.count()).toBe(a.count()); // no RNG: rebuilds agree by construction
  });

  it("an unknown id throws — the wiring only ever passes the two", () => {
    expect(() => stationFor("carriage")).toThrow(TypeError);
  });
});
