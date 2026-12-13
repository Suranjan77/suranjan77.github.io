/**
 * draw-window.ts — the rose window in its iron weathering rack.
 *
 * The rack is cut once into a static B.Ink (iron stanchions, cross-beam, feet,
 * clamps and outer iron hoop). The window pane itself is recut as t or schedule
 * changes from `noisePicture(pic, schedule, t)`: crisp hatched petals and rings
 * at low t, loosening into scattered grain until the pane reads as static at t = 1.
 * Glass colour appears only as thin verdigris Wash.
 */
import type { Schedule } from "@/viz/kit/math/diffusion";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { noisePicture, type Picture } from "./model";

export interface WindowDraw {
  centre: readonly [number, number];
  radius: number;
  rack: readonly [number, number, number, number];
}

function circleRing(cx: number, cy: number, r: number, steps = 64): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/** Cuts the static iron weathering rack and outer hoop into `ink`. */
export function drawRack(ink: B.Ink, o: WindowDraw): void {
  const [x0, y0, x1, y1] = o.rack;
  const [cx, cy] = o.centre;
  const r = o.radius;

  ink.group("rack");
  // Heavy iron top beam and lower sill
  B.stroke(ink, [[x0, y0], [x1, y0]], 2.6);
  B.stroke(ink, [[x0, y0 + 10], [x1, y0 + 10]], 1.1);
  B.stroke(ink, [[x0 - 14, y1], [x1 + 14, y1]], 2.8);
  B.stroke(ink, [[x0 - 10, y1 - 8], [x1 + 10, y1 - 8]], 1.0);
  // Left and right iron stanchions
  B.stroke(ink, [[x0 + 16, y0], [x0 + 16, y1]], 2.4);
  B.stroke(ink, [[x0 + 24, y0 + 10], [x0 + 24, y1 - 8]], 1.0);
  B.stroke(ink, [[x1 - 16, y0], [x1 - 16, y1]], 2.4);
  B.stroke(ink, [[x1 - 24, y0 + 10], [x1 - 24, y1 - 8]], 1.0);
  // Four clamps gripping the rose hoop to the rack
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const ca = Math.cos(a), sa = Math.sin(a);
    B.stroke(ink, [
      [cx + (r + 4) * ca, cy + (r + 4) * sa],
      [cx + (r + 24) * ca, cy + (r + 24) * sa],
    ], 2.0);
  }

  ink.group("hoop");
  B.outline(ink, circleRing(cx, cy, r + 6, 72), { w: 2.6 });
  B.outline(ink, circleRing(cx, cy, r, 72), { w: 1.4 });
}

/**
 * Cuts the weathered rose window pane into `ink` from `noisePicture(pic, schedule, t)`.
 * Low t renders ordered hachure density along the rose petals and rings; high t
 * loosens the strokes into scattered grain until the pane reads as static.
 */
export function drawWindowPane(
  ink: B.Ink,
  pic: Picture,
  schedule: Schedule,
  t: number,
  o: WindowDraw,
): void {
  const vals = noisePicture(pic, schedule, t);
  const [cx, cy] = o.centre;
  const r = o.radius - 5;
  const cell = (2 * r) / pic.cols;

  // Lead tracery lines soften and break as t grows
  ink.group("tracery");
  if (t < 0.72) {
    const keep = 1 - t / 0.72;
    const spokes = 8;
    for (let k = 0; k < spokes; k++) {
      const a = (k / spokes) * Math.PI * 2;
      const r0 = r * 0.22;
      const r1 = r * (0.22 + 0.74 * keep);
      B.stroke(ink, [
        [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0],
        [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1],
      ], 0.9 * keep + 0.35);
    }
    B.outline(ink, circleRing(cx, cy, r * 0.22, 32), { w: 0.9 * keep + 0.3 });
    B.outline(ink, circleRing(cx, cy, r * 0.88, 56), { w: 0.8 * keep + 0.3 });
  }

  // Hachure density and weathered grain from the noisy pixel buffer
  ink.group("grain");
  for (let row = 0; row < pic.rows; row++) {
    for (let col = 0; col < pic.cols; col++) {
      const wx = cx - r + (col + 0.5) * cell;
      const wy = cy - r + (row + 0.5) * cell;
      if (Math.hypot(wx - cx, wy - cy) > r - cell * 0.35) continue;

      const v = vals[row * pic.cols + col]; // roughly in [-2.5, 2.5]
      const density = Math.max(0, Math.min(1, (v + 1) * 0.5));
      if (density < 0.22) continue;

      // Deterministic per-cell angle jitter that widens with t (ordered hachure -> static grain)
      const h = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453;
      const frac = h - Math.floor(h);
      const baseAngle = -Math.PI / 4;
      const angle = baseAngle + (frac - 0.5) * Math.PI * t;
      const len = cell * (0.34 + 0.42 * density) * (1 - 0.38 * t);
      const dx = Math.cos(angle) * len * 0.5;
      const dy = Math.sin(angle) * len * 0.5;
      const w = 0.55 + 0.85 * density;

      ink.add([[wx - dx, wy - dy], [wx + dx, wy + dy]], w);
      if (density > 0.68) {
        // Second cross-hatch pass for deep glass tone
        const a2 = angle + Math.PI / 2;
        const dx2 = Math.cos(a2) * len * 0.42;
        const dy2 = Math.sin(a2) * len * 0.42;
        ink.add([[wx - dx2, wy - dy2], [wx + dx2, wy + dy2]], w * 0.75);
      }
    }
  }
}

/** Creates the thin verdigris glass Wash for the rose pane. */
export function makeWindowWash(o: WindowDraw): Wash {
  const [cx, cy] = o.centre;
  const r = o.radius - 4;
  const pts = circleRing(cx, cy, r, 60);
  const path = new Path2D();
  pts.forEach(([x, y], i) => {
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  });
  path.closePath();

  const wash = new Wash({ scale: 1 });
  wash.add({
    path,
    polys: [pts],
    color: PIGMENT.diffusion,
    alpha: 0.22,
    t0: 0,
    dur: 0.01,
    spill: 2.5,
    offset: [1.5, 1],
    seed: 11,
  });
  return wash;
}
