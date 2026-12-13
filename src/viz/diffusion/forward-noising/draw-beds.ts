/**
 * draw-beds.ts — the yard's sample beds: three shallow sand trays on the bench
 * below the weathering rack, holding the pinned cloud of grains, plus the six
 * brass-tagged grains and their smooth journey-lines when the tags are lifted.
 */
import { alphaBar, type Schedule } from "@/viz/kit/math/diffusion";
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { halfwayTime, journey, noise, type Cloud } from "./model";

export interface BedsDraw {
  bench: readonly [number, number, number, number];
  centre: readonly [number, number];
  scale: number;
}

/** Isotropic map from math coordinates (x, y) to world coordinates inside the bench. */
export function bedToWorld(x: number, y: number, o: BedsDraw): [number, number] {
  const [x0, y0, x1, y1] = o.bench;
  const pad = 18;
  const wx = o.centre[0] + x * o.scale;
  const wy = o.centre[1] - y * o.scale; // +y math is up on the bench
  return [
    Math.max(x0 + pad, Math.min(x1 - pad, wx)),
    Math.max(y0 + pad, Math.min(y1 - pad, wy)),
  ];
}

function smallRing(cx: number, cy: number, r: number, steps = 16): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/** Cuts the static workbench frame and three shallow tray outlines into `ink`. */
export function drawBench(ink: B.Ink, o: BedsDraw): void {
  const [x0, y0, x1, y1] = o.bench;
  ink.group("bench");
  borderInk(ink, [x0, y0, x1, y1]);
  // Bench timber joints along the top and bottom apron
  B.stroke(ink, [[x0 + 10, y0 + 10], [x1 - 10, y0 + 10]], 0.65);
  B.stroke(ink, [[x0 + 10, y1 - 10], [x1 - 10, y1 - 10]], 0.65);

  // Subtle dashed/fine tray rims locating the three original sand beds (ring, stripe, cluster)
  ink.group("trays");
  const ringC = bedToWorld(-0.95, 0.55, o);
  B.outline(ink, smallRing(ringC[0], ringC[1], 0.78 * o.scale, 36), { w: 0.65 });
  const clusterC = bedToWorld(1.13, 0.98, o);
  B.outline(ink, smallRing(clusterC[0], clusterC[1], 0.42 * o.scale, 28), { w: 0.65 });
  const stripeA = bedToWorld(0.05, -0.25, o);
  const stripeB = bedToWorld(2.15, -0.25, o);
  const stripeC = bedToWorld(2.15, -1.08, o);
  const stripeD = bedToWorld(0.05, -1.08, o);
  ink.add([stripeA, stripeB, stripeC, stripeD, stripeA], 0.65);
}

/**
 * Cuts all pinned sand grains at (schedule, t) into `ink`. When `showTags` is true,
 * also cuts the six journey-lines from `journey(x0, eps, schedule)`, a halfway tick
 * at `halfwayTime(schedule)`, and a brass tag ring around each tracked grain.
 */
export function drawBeds(
  ink: B.Ink,
  cloud: Cloud,
  schedule: Schedule,
  t: number,
  tracked: readonly number[],
  showTags: boolean,
  o: BedsDraw,
): void {
  const pts = noise(cloud, schedule, t);
  const trackedSet = new Set(tracked);

  ink.group("grains");
  for (let i = 0; i < cloud.n; i++) {
    const [wx, wy] = bedToWorld(pts[2 * i], pts[2 * i + 1], o);
    const r = trackedSet.has(i) && showTags ? 3.2 : 2.4;
    ink.add([[wx - r, wy], [wx + r, wy]], 1.45);
    ink.add([[wx, wy - r], [wx, wy + r]], 1.45);
  }

  if (!showTags) return;

  const tHalf = halfwayTime(schedule);
  const aHalf = alphaBar(schedule, tHalf);
  const saHalf = Math.sqrt(aHalf);
  const snHalf = Math.sqrt(1 - aHalf);

  ink.group("journeys");
  for (const idx of tracked) {
    const x0: [number, number] = [cloud.x0[2 * idx], cloud.x0[2 * idx + 1]];
    const eps: [number, number] = [cloud.eps[2 * idx], cloud.eps[2 * idx + 1]];
    const path = journey(x0, eps, schedule, 48).map(([x, y]) => bedToWorld(x, y, o));
    B.stroke(ink, path, 1.15);
  }

  ink.group("halfTicks");
  for (const idx of tracked) {
    const hx = saHalf * cloud.x0[2 * idx] + snHalf * cloud.eps[2 * idx];
    const hy = saHalf * cloud.x0[2 * idx + 1] + snHalf * cloud.eps[2 * idx + 1];
    const [wx, wy] = bedToWorld(hx, hy, o);
    ink.add([[wx - 4.5, wy - 4.5], [wx + 4.5, wy + 4.5]], 1.3);
    ink.add([[wx - 4.5, wy + 4.5], [wx + 4.5, wy - 4.5]], 1.3);
  }

  ink.group("tags");
  for (const idx of tracked) {
    const [wx, wy] = bedToWorld(pts[2 * idx], pts[2 * idx + 1], o);
    B.outline(ink, smallRing(wx, wy, 9.5, 20), { w: 1.8 });
    // Small brass tag stem attached to the ring
    ink.add([[wx + 9.5, wy], [wx + 17, wy - 5]], 1.4);
  }
}
