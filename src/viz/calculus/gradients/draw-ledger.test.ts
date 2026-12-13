// draw-ledger.test.ts — the climb ledger's geometry, pinned against the frozen board and the
// model itself: the plumb hangs where the design hangs it and deepens with steepness, the mark
// rides the signed climb exactly where the arithmetic is exact, the staff's scale reads −12 to
// +12 with zero in the middle, and no arm direction can push the mark off the staff. The
// scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawLedger, ledgerCut } from "./draw-ledger";

const LEDGER: [number, number, number, number] = [1300, 150, 1880, 640]; // C4's frozen LAYOUT.ledger

describe("the climb ledger", () => {
  it("the plumb's pivot and the staff stand where the design places them — exact", () => {
    const c = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0);
    expect(c.pivot).toEqual([1420, 210]);            // 120 right of the edge, 60 below the top
    expect(c.staff).toEqual([[1640, 240], [1640, 480]]); // x0 + 340; y0 + 90 down to y0 + 330
  });

  it("the plumb hangs deeper with steepness — √18 at the origin, 1.08 on the shoulder", () => {
    const steep = ledgerCut(LEDGER, { x: 0, y: 0 }, 0); // ∇f = [3, −3]: m = √18 ≈ 4.2426…
    expect(steep.m).toBeCloseTo(4.242640687119285, 12);
    expect(steep.bob[0]).toBe(1420);                    // the plumb hangs straight down
    expect(steep.bob[1]).toBeCloseTo(283.154329, 6);    // 210 + 18 + 13·√18
    const flat = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0); // ∇f = [0, −1.08]: m = 1.08
    expect(flat.m).toBeCloseTo(1.08, 12);
    expect(flat.bob[1]).toBeCloseTo(242.04, 6);         // 210 + 32.04 — the offset keeps a line at m = 0
  });

  it("the mark rides the climb — signed, ten pixels a unit, zero at the staff's middle", () => {
    const east = ledgerCut(LEDGER, { x: 0, y: 0 }, 0); // arm east: climb = ∇f·[1, 0] = 3
    expect(east.climb).toBe(3);                        // exact: axis-aligned against exact doubles
    expect(east.mark).toEqual([1640, 330]);            // 360 − 10·3 — thirty above zero
    const across = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0); // the arm runs across the needle there
    expect(across.climb).toBe(0);
    expect(across.mark).toEqual([1640, 360]);          // zero — the staff's middle
  });

  it("at (1, 0) the needle points south — θ = ±90 swings the mark to exactly ±3", () => {
    // grad(1, 0) = [0, −3]: gx is an exact zero in doubles, so cos(π/2)'s 6.1e-17 multiplies
    // nothing and −sin(±π/2) = ∓1 exactly — the climb is exact at both quarter turns.
    const up = ledgerCut(LEDGER, { x: 1, y: 0 }, 90);
    expect(up.climb).toBe(3);
    expect(up.mark[1]).toBe(330);
    const down = ledgerCut(LEDGER, { x: 1, y: 0 }, -90);
    expect(down.climb).toBe(-3);
    expect(down.mark[1]).toBe(390);
  });

  it("the staff's scale reads signed — seven ticks, zero in the middle", () => {
    const c = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0);
    expect(c.ticks.map(t => t.v)).toEqual([-12, -8, -4, 0, 4, 8, 12]);
    expect(c.ticks.map(t => t.y)).toEqual([480, 440, 400, 360, 320, 280, 240]); // 360 − 10·v, exact
  });

  it("the mark never leaves the staff — at any pin and any turn of the arm", () => {
    // The steepest |∇f| in the window is ≈ 11.985 at the corners, inside the ±12 range: the
    // gauge needs no clamp because nothing can overflow it.
    for (const x of [-2.2, -1, 0, 1, 2.2]) {
      for (const y of [-1.45, -1, 0, 1, 1.45]) {
        for (const theta of [0, 90, -90, 180, 45]) {
          const c = ledgerCut(LEDGER, { x, y }, theta);
          expect(Math.abs(c.climb)).toBeLessThanOrEqual(12);
          expect(c.mark[1]).toBeGreaterThanOrEqual(240);
          expect(c.mark[1]).toBeLessThanOrEqual(480);
        }
      }
    }
  });

  it("the whole ledger goes into one ink — fourteen strokes, all in the main group", () => {
    const ink = new B.Ink();
    drawLedger(ink, LEDGER, { x: -1, y: -0.8 }, 0);
    expect(ink.count()).toBe(14); // frame 2, plumb 1, pivot 1, bob 1, staff 1, ticks 7, mark 1
    expect(ink.groups()).toEqual(["main"]);
  });
});
