import { describe, expect, it } from "vitest";
import { drawWheel } from "./draw-wheel";

/** A context that only counts: every arc radius in order, every stroke, fill and moveTo. */
function recorder() {
  const arcs: number[] = [];
  const moves: [number, number][] = [];
  let strokes = 0;
  let fills = 0;
  const ctx = {
    save() {}, restore() {}, beginPath() {}, lineTo() {},
    arc(_x: number, _y: number, r: number) { arcs.push(r); },
    moveTo(x: number, y: number) { moves.push([x, y]); },
    stroke() { strokes++; },
    fill() { fills++; },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, arcs, moves, counts: () => ({ strokes, fills }) };
}

// The wheel fields of Scene.tsx's frozen LAYOUT.
const WHEEL = { centre: [1470, 265] as const, radius: 95 };

describe("drawWheel", () => {
  it("at rest draws rim, six spokes and notches, hub, pin and knob — twenty-one marks, nothing more", () => {
    const r = recorder();
    drawWheel(r.ctx, 0, [1470, 170], WHEEL); // the handle at twelve o'clock: (1470, 265 − 95)
    expect(r.arcs).toEqual([95, 85, 16, 3, 9, 2.4]); // two rims, hub, pin, knob ring, knob pin
    expect(r.counts()).toEqual({ strokes: 16, fills: 2 }); // four rings + six spokes + six notches
    // Spoke zero points up from the hub's edge: (1470, 265 − 17).
    expect(r.moves[0][0]).toBeCloseTo(1470, 6);
    expect(r.moves[0][1]).toBeCloseTo(248, 6);
  });

  it("turns with the value — at half travel spoke zero points down and nothing is dropped", () => {
    const r = recorder();
    drawWheel(r.ctx, Math.PI, [1470, 360], WHEEL); // u = 0.5: one half turn from rest
    expect(r.counts()).toEqual({ strokes: 16, fills: 2 }); // the same twenty-one marks
    expect(r.moves[0][0]).toBeCloseTo(1470, 6);
    expect(r.moves[0][1]).toBeCloseTo(282, 6); // (1470, 265 + 17) — spoke zero under the knob
  });
});
