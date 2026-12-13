import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { STRIP, drawStripFrame, formatDet, slotCentreX } from "./draw-strip";

describe("draw-strip", () => {
  it("spaces the six setting slots evenly across [240, 1140] and formats det A cleanly", () => {
    expect([STRIP.x0, STRIP.y0, STRIP.x1, STRIP.y1]).toEqual([240, 985, 1140, 1030]);
    expect(slotCentreX(0)).toBe(315);
    expect(slotCentreX(5)).toBe(1065);
    expect(formatDet(1)).toBe("1.00");
    expect(formatDet(2)).toBe("2.00");
    expect(formatDet(0.02)).toBe("0.02");
    expect(formatDet(-2)).toBe("−2.00");
    expect(formatDet(-0)).toBe("0.00");
  });

  it("cuts the brass strip frame and active underline deterministically", () => {
    const rigid = new B.Ink();
    const inside = new B.Ink();
    drawStripFrame(rigid, "rigid", 1);
    drawStripFrame(inside, "inside-out", -2);
    expect(rigid.count()).toBeGreaterThan(10);
    // Rigid has the two-line underline under its word; inside-out does not underline the 6 slots.
    expect(rigid.count()).toBeGreaterThan(inside.count());
  });
});
