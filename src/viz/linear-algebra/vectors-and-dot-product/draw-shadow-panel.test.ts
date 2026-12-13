import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { ROD, analysePair, polar } from "./model";
import { DIAL } from "./draw-sundial";
import { PANEL_H, drawShadowPanel, panelRect } from "./draw-shadow-panel";

describe("draw-shadow-panel", () => {
  it("computes the panel rectangle on the right for positive shadow and left for negative", () => {
    const pos = analysePair(polar(30, 1.8), ROD);
    const rPos = panelRect(pos.shadow)!;
    expect(rPos[0]).toBe(DIAL.cx);
    expect(rPos[2]).toBeCloseTo(DIAL.cx + pos.shadow * DIAL.scale, 6);
    expect(rPos[3] - rPos[1]).toBe(PANEL_H);

    const neg = analysePair(polar(120, 1.8), ROD);
    const rNeg = panelRect(neg.shadow)!;
    expect(rNeg[2]).toBe(DIAL.cx);
    expect(rNeg[0]).toBeLessThan(DIAL.cx);
  });

  it("empties the panel at 90° and cross-hatches more strokes when negative", () => {
    const edge = analysePair(polar(90, 1.8), ROD);
    expect(panelRect(edge.shadow)).toBeNull();

    const posInk = new B.Ink();
    drawShadowPanel(posInk, new Wash(), 30, 1.8, analysePair(polar(30, 1.8), ROD));
    const negInk = new B.Ink();
    drawShadowPanel(negInk, new Wash(), 120, 1.8, analysePair(polar(120, 1.8), ROD));
    expect(negInk.count()).toBeGreaterThan(posInk.count());
  });
});
