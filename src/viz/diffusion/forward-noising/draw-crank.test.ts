import { describe, expect, it } from "vitest";
import { drawCrank, drawTagRing } from "./draw-crank";

function recorder() {
  const arcs: number[] = [];
  let strokes = 0;
  let fills = 0;
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc(_x: number, _y: number, r: number) {
      arcs.push(r);
    },
    stroke() {
      strokes++;
    },
    fill() {
      fills++;
    },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, arcs, counts: () => ({ strokes, fills }) };
}

const CRANK = {
  centre: [865, 275] as const,
  radius: 88,
  from: -Math.PI * 0.75,
  to: Math.PI * 0.75,
  rackEdgeX: 675,
};

const TAG_RING = {
  off: [825, 465] as const,
  on: [905, 465] as const,
};

describe("draw-crank", () => {
  it("draws the drive shaft, dial rims, 11 ticks, halfway notch, hub, arm and handle", () => {
    const r = recorder();
    drawCrank(r.ctx, 0.5, 0.49, [865, 187], CRANK);
    expect(r.arcs).toContain(88);
    expect(r.arcs).toContain(77);
    expect(r.arcs).toContain(11);
    expect(r.counts().strokes).toBeGreaterThanOrEqual(17);
    expect(r.counts().fills).toBe(2);
  });

  it("draws the brass tag ring in both lowered and lifted positions", () => {
    const off = recorder();
    drawTagRing(off.ctx, false, TAG_RING);
    expect(off.arcs).toContain(15);
    expect(off.counts().fills).toBe(1);

    const on = recorder();
    drawTagRing(on.ctx, true, TAG_RING);
    expect(on.arcs).toContain(15);
    expect(on.counts().fills).toBe(1);
  });
});
