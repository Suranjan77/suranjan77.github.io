import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { ROD, polar } from "./model";
import { STRIP, drawComponentStrip, formatDot, stripSegments } from "./draw-strip";

describe("draw-strip", () => {
  it("formats 3.12 at start, 0 at 90°, and unicode minus when negative", () => {
    expect(formatDot(3.1177)).toBe("3.12");
    expect(formatDot(0.001)).toBe("0");
    expect(formatDot(-1.52)).toBe("−1.52");
  });

  it("keeps segments inside the ruled bar and equals a·b", () => {
    const a = polar(30, 1.8);
    const seg = stripSegments(a, ROD);
    expect(seg.total).toBeCloseTo(3.1177, 3);
    expect(seg.p1[0]).toBe(STRIP.midX);
    expect(seg.p1[1]).toBeGreaterThan(STRIP.midX);
    expect(seg.p1[1]).toBeLessThan(STRIP.x1);

    const ink = new B.Ink();
    drawComponentStrip(ink, new Wash(), a, ROD);
    expect(ink.count()).toBeGreaterThanOrEqual(3);
  });
});
