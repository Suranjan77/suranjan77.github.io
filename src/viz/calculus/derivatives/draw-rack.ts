// draw-rack.ts — the toothed h rack along the survey sheet's foot rail and the brass tap stop.
// Pure: maths in, strokes into B.Ink; no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";
import { rackFromH } from "./model";
import type { Pt2, Rect } from "./sheet";

export const RACK_TICKS = [2, 1, 0.5, 0.1, 0.01, 0.001] as const;

export interface RackTick {
  readonly h: number;
  readonly label: string;
  readonly x: number;
}

export interface RackCut {
  readonly rect: Rect;
  readonly u: number;
  readonly pawlX: number;
  readonly pawlY: number;
  readonly ticks: readonly RackTick[];
  readonly tapAt: readonly [number, number];
  readonly tapRadius: number;
  readonly tapProgress: number;
  readonly runText: string;
}

export function rackCut(
  h: number,
  tapProgress: number,
  rect: Rect,
  tapAt: readonly [number, number],
  tapRadius: number,
): RackCut {
  const [x0, y0, x1, y1] = rect;
  const u = rackFromH(h);
  const trackX0 = x0 + 14;
  const trackX1 = x1 - 14;
  const pawlX = trackX0 + u * (trackX1 - trackX0);
  const pawlY = (y0 + y1) / 2;

  const ticks: RackTick[] = RACK_TICKS.map((val) => ({
    h: val,
    label: val >= 0.1 ? String(val) : val.toFixed(val === 0.01 ? 2 : 3),
    x: trackX0 + rackFromH(val) * (trackX1 - trackX0),
  }));

  const runText = h >= 0.1 ? `run ${h.toFixed(2)}` : `run ${h.toFixed(3)}`;

  return {
    rect,
    u,
    pawlX,
    pawlY,
    ticks,
    tapAt,
    tapRadius,
    tapProgress: Math.max(0, Math.min(1, tapProgress)),
    runText,
  };
}

export function drawRack(ink: B.Ink, cut: RackCut): void {
  const [x0, y0, x1, y1] = cut.rect;
  const midY = (y0 + y1) / 2;

  // Rack rail top and bottom bars.
  B.stroke(ink, [[x0, y0 + 4], [x1, y0 + 4]], 1.2, { swell: false });
  B.stroke(ink, [[x0, y1 - 4], [x1, y1 - 4]], 1.4, { swell: false });
  ink.add([[x0, y0 + 4], [x0, y1 - 4]], 1.3);
  ink.add([[x1, y0 + 4], [x1, y1 - 4]], 1.3);

  // Fine rack teeth along the upper edge of the rail.
  const step = 12;
  for (let tx = x0 + 10; tx <= x1 - 10; tx += step) {
    ink.add([[tx, y0 + 4], [tx, y0 + 10]], 0.8);
  }

  // Log-scale graduation ticks below the rack.
  for (const t of cut.ticks) {
    ink.add([[t.x, y1 - 4], [t.x, y1 + 4]], 1.0);
  }

  // Sliding pawl carriage straddling the rack at pawlX.
  const px = cut.pawlX;
  const pawlBody: Pt2[] = [
    [px - 11, y0 - 2],
    [px + 11, y0 - 2],
    [px + 11, y1 + 2],
    [px - 11, y1 + 2],
  ];
  B.outline(ink, pawlBody, { closed: true, w: 1.75, run: 0 });
  // Pawl pointer tooth & centre pin.
  ink.add([[px, y0 - 2], [px, y0 - 8]], 1.5);
  ink.dot(px, midY, 3.0);

  // Brass tap stop at the rack's right end.
  const [cx, cy] = cut.tapAt;
  const r = cut.tapRadius;
  const outer: Pt2[] = [];
  const inner: Pt2[] = [];
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI * 2) / 40;
    outer.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    inner.push([cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6)]);
  }
  B.outline(ink, outer, { closed: true, w: 1.8, run: 0 });
  B.outline(ink, inner, { closed: true, w: 1.0, run: 0 });
  ink.dot(cx, cy, 2.4);

  // Progress arc inside the tap collar while held.
  if (cut.tapProgress > 0.01) {
    const segs = Math.max(4, Math.ceil(cut.tapProgress * 40));
    const arc: Pt2[] = [];
    const ar = r - 3;
    for (let i = 0; i <= segs; i++) {
      const a = -Math.PI / 2 + (i / segs) * cut.tapProgress * Math.PI * 2;
      arc.push([cx + Math.cos(a) * ar, cy + Math.sin(a) * ar]);
    }
    B.outline(ink, arc, { closed: false, w: 2.4, taper: 4 });
  }
}
