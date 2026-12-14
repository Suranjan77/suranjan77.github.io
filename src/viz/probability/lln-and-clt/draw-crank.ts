import { B } from "@/viz/plate/engine/index.js";
import { SCOOP_COUNTS } from "./model";

export const CRANK = {
  cx: 1330,
  cy: 700,
  r: 85,
  gearInnerR: 54,
  gearOuterR: 64,
  hubR: 15,
  teeth: 16,
  from: (-3 * Math.PI) / 4,
  to: (3 * Math.PI) / 4,
  captionY: 828,
} as const;

export const CRANK_CAPTION = "1 · 2 · 5 · 30 scoops";

/** Canvas angle in radians for a continuous crank dial value in [0, 3]. */
export function crankAngle(value: number): number {
  const clamped = Math.max(0, Math.min(3, value));
  return CRANK.from + (clamped / 3) * (CRANK.to - CRANK.from);
}

/** World coordinates of the four detent label positions around the gear rim (outside teeth & ticks). */
export function detentLabels(): { text: string; x: number; y: number }[] {
  const labelR = CRANK.r + 14;
  return SCOOP_COUNTS.map((n, i) => {
    const a = crankAngle(i);
    return { text: String(n), x: CRANK.cx + Math.cos(a) * labelR, y: CRANK.cy + Math.sin(a) * labelR + 5 };
  });
}

/** Cut the toothed gear wheel, detent ticks, crank arm and handle grip into `ink`. */
export function drawCrank(ink: B.Ink, value: number): void {
  const { cx, cy, gearInnerR, gearOuterR, hubR, teeth } = CRANK;

  // 16-tooth gear wheel outline.
  const gear: [number, number][] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.7;
    gear.push([cx + Math.cos(a0) * gearInnerR, cy + Math.sin(a0) * gearInnerR]);
    gear.push([cx + Math.cos(a1) * gearOuterR, cy + Math.sin(a1) * gearOuterR]);
    gear.push([cx + Math.cos(a2) * gearOuterR, cy + Math.sin(a2) * gearOuterR]);
    gear.push([cx + Math.cos(a3) * gearInnerR, cy + Math.sin(a3) * gearInnerR]);
  }
  B.outline(ink, gear, { w: 1.5 });

  // Inner hub circle.
  const hub: [number, number][] = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [cx + Math.cos(a) * hubR, cy + Math.sin(a) * hubR];
  });
  B.outline(ink, hub, { w: 1.5 });

  // Four detent notch ticks outside the gear.
  for (let i = 0; i < SCOOP_COUNTS.length; i++) {
    const a = crankAngle(i);
    B.stroke(
      ink,
      [
        [cx + Math.cos(a) * (gearOuterR + 4), cy + Math.sin(a) * (gearOuterR + 4)],
        [cx + Math.cos(a) * (gearOuterR + 13), cy + Math.sin(a) * (gearOuterR + 13)],
      ],
      1.6,
      { taper: 2 },
    );
  }

  // Crank arm and grip knob at the live dial angle.
  const a = crankAngle(value);
  const hx = cx + Math.cos(a) * (CRANK.r - 16);
  const hy = cy + Math.sin(a) * (CRANK.r - 16);
  const nx = -Math.sin(a) * 5;
  const ny = Math.cos(a) * 5;
  B.outline(
    ink,
    [
      [cx + nx, cy + ny],
      [hx + nx * 0.7, hy + ny * 0.7],
      [hx - nx * 0.7, hy - ny * 0.7],
      [cx - nx, cy - ny],
    ],
    { w: 1.8 },
  );
  const knob: [number, number][] = Array.from({ length: 20 }, (_, i) => {
    const ka = (i / 20) * Math.PI * 2;
    return [hx + Math.cos(ka) * 10, hy + Math.sin(ka) * 10];
  });
  B.outline(ink, knob, { w: 1.8 });
  ink.dot(hx, hy, 2.8);
}
