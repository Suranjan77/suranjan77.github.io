/**
 * draw-profile.ts — the stamped target profile across the upper two-thirds:
 * engraved as a fine double rule with perpendicular stamp ticks along it,
 * inside a lightly framed workbench window with a zero baseline.
 */
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { LAYOUT, xToWorld, yToWorld } from "./coords";
import { sampleXs, targets, type TargetId } from "./model";

const DOUBLE_OFFSET = 3.2;
const TICK_HALF = 6.5;

export function drawProfile(ink: B.Ink, targetId: TargetId): void {
  const [x0, y0, x1, y1] = LAYOUT.field;
  const f = targets[targetId].f;
  const xs = sampleXs();

  ink.group("field-frame");
  borderInk(ink, [x0, y0, x1, y1]);
  // Zero horizontal hairline and vertical center rule
  const zy = yToWorld(0);
  const zx = xToWorld(0);
  ink.add([[LAYOUT.plotX[0], zy], [LAYOUT.plotX[1], zy]], 0.45);
  ink.add([[zx, LAYOUT.plotY[0]], [zx, LAYOUT.plotY[1]]], 0.35);

  // Sample the target curve in world units
  const pts: [number, number][] = xs.map((x) => [xToWorld(x), yToWorld(f(x))]);
  const upper: [number, number][] = [];
  const lower: [number, number][] = [];

  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    upper.push([pts[i][0] + nx * DOUBLE_OFFSET, pts[i][1] + ny * DOUBLE_OFFSET]);
    lower.push([pts[i][0] - nx * DOUBLE_OFFSET, pts[i][1] - ny * DOUBLE_OFFSET]);
  }

  ink.group("profile-double");
  B.outline(ink, upper, { w: 1.5, closed: false, taper: 4, seed: 11 });
  B.outline(ink, lower, { w: 1.0, closed: false, taper: 4, seed: 13 });

  // Perpendicular stamp ticks spaced evenly along the profile
  ink.group("profile-ticks");
  for (let i = 4; i < pts.length - 4; i += 6) {
    const prev = pts[i - 1];
    const next = pts[i + 1];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const [px, py] = pts[i];
    ink.add(
      [
        [px - nx * TICK_HALF, py - ny * TICK_HALF],
        [px + nx * TICK_HALF, py + ny * TICK_HALF],
      ],
      0.85,
    );
  }
}
