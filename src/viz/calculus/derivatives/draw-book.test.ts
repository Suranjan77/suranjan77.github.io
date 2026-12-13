import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CORNER_X, PROFILES, SUMMIT_X } from "./model";
import { LAYOUT } from "./sheet";
import { bookCut, drawBook, type BookSample } from "./draw-book";

describe("draw-book", () => {
  it("traces contiguous grade curves on the pass and places the dot on the zero line at the summit", () => {
    const samples: BookSample[] = [];
    for (let x = -2.0; x <= 2.0; x += 0.1) {
      samples.push({ x, grade: PROFILES.pass.df(x) });
    }
    const cut = bookCut(PROFILES.pass, SUMMIT_X, samples, LAYOUT.book);
    expect(cut.segments).toHaveLength(1);
    expect(cut.openCircles).toHaveLength(0);
    expect(cut.marginalNote).toBeNull();
    expect(cut.currentDot![1]).toBeCloseTo(cut.zeroY, 6);

    const ink = new B.Ink();
    drawBook(ink, cut);
    expect(ink.count()).toBeGreaterThan(10);
  });

  it("splits the trace cleanly across chainage 900 on the broken road and shows open circles + marginal note", () => {
    const samples: BookSample[] = [];
    for (let x = -1.5; x <= 1.5; x += 0.1) {
      samples.push({ x, grade: PROFILES.broken.df(x) });
    }
    const cut = bookCut(PROFILES.broken, CORNER_X, samples, LAYOUT.book);
    expect(cut.segments).toHaveLength(2);
    expect(cut.openCircles).toHaveLength(2);
    expect(cut.currentDot).toBeNull();
    expect(cut.marginalNote?.text).toContain("900");

    const ink = new B.Ink();
    drawBook(ink, cut);
    expect(ink.count()).toBeGreaterThan(12);
  });
});
