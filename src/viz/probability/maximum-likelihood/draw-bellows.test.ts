// draw-bellows.test.ts — the pump's geometry and squeeze rule, pinned against the printer and
// P83's wiring: every part inside the r 55 press circle at rest and fully pressed, the chamber
// closing 60 → 22 px with the boards never touching, six ink entries whatever the squeeze.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PUMP, boardUnderY, drawBellows } from "./draw-bellows";

describe("the bellows", () => {
  it("sits on the hold's wiring — LAYOUT.bellows [1230, 640, 55] (P83)", () => {
    expect(PUMP.cx).toBe(1230);
    expect(PUMP.cy).toBe(640);
    expect(PUMP.r).toBe(55);
  });

  it("every part stays inside the press circle at rest and fully pressed", () => {
    const dist = (x: number, y: number) => Math.hypot(x - PUMP.cx, y - PUMP.cy);
    // worst case overall — the foot's corners at rest (printer: 53.852)
    expect(dist(PUMP.cx - PUMP.footHalf, PUMP.footBot)).toBeCloseTo(53.85, 2);
    for (const v of [0, 1]) {
      const u = boardUnderY(v), top = u - PUMP.moveT;
      for (const s of [-1, 1]) {
        expect(dist(PUMP.cx + s * PUMP.footHalf, PUMP.footBot)).toBeLessThan(PUMP.r); // foot: 53.85
        expect(dist(PUMP.cx + s * PUMP.boardHalf, PUMP.baseBot)).toBeLessThan(PUMP.r); // base: 51.03
        expect(dist(PUMP.cx + s * PUMP.boardHalf, top)).toBeLessThan(PUMP.r);          // board top corners
        expect(dist(PUMP.cx + s * PUMP.boardHalf, u)).toBeLessThan(PUMP.r);            // board underside
      }
      expect(dist(PUMP.cx, top - PUMP.knobDotDy - PUMP.knobDotR)).toBeLessThan(PUMP.r); // ball top: 49.5
    }
    // the pleats swing ±20 about the centre column — well inside
    expect(Math.hypot(PUMP.pleatHalf, PUMP.baseTop - PUMP.cy)).toBeLessThan(PUMP.r); // 36.06
  });

  it("the squeeze closes the chamber without the boards ever touching", () => {
    expect(boardUnderY(0)).toBe(610);                    // at rest
    expect(boardUnderY(0.25)).toBeCloseTo(619.5, 6);
    expect(boardUnderY(0.5)).toBe(629);
    expect(boardUnderY(1)).toBe(648);                    // fully pressed
    expect(PUMP.baseTop - boardUnderY(0)).toBe(60);      // chamber open at rest
    expect(PUMP.baseTop - boardUnderY(1)).toBe(22);      // ... and pressed: pleats stay visible
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      expect(PUMP.baseTop - boardUnderY(v)).toBeGreaterThan(0); // the boards never meet
    }
  });

  it("six ink entries whatever the squeeze — deterministic rebuilds", () => {
    const count = (v: number) => {
      const ink = new B.Ink();
      drawBellows(ink, v);
      return ink.count();
    };
    expect(count(0)).toBe(6);   // base, foot, pleats, board, stem, ball
    expect(count(1)).toBe(6);   // the same six at full press — no stroke vanishes or appears
    expect(count(0.5)).toBe(6);
    const a = new B.Ink(), b = new B.Ink();
    drawBellows(a, 0.37);
    drawBellows(b, 0.37);
    expect(b.count()).toBe(a.count()); // no RNG: rebuilds agree by construction
  });

  it("the press circle stands in the clearing between the heaps", () => {
    // printer (print-mle10.mjs): clean-day rods end at x 1137.5 — 37.5 px past the circle's edge;
    // the sack rod stands at 1490, 205 px past the far edge. Rods stand at the fixtures' own values
    // (P80 pins them), never at the carriage, so no reachable setting brings a rod into the span.
    // This suite pins only the span arithmetic; the fixtures and mapping are pinned upstream.
    expect(PUMP.cx - PUMP.r).toBe(1175);
    expect(PUMP.cx + PUMP.r).toBe(1285);
  });
});
