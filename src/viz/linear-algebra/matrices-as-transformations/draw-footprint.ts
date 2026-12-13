import { B, FONTS, Wash, engraveText } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { baseFootprint, type Mat3 } from "./model";

export const PLAN = {
  x0: 1330,
  y0: 800,
  x1: 1660,
  y1: 980,
  ox: 1455,
  oy: 895,
  scale: 42,
} as const;

const rectPoly = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export function planPolygon(m: Mat3): {
  pts: [number, number][];
  signedArea: number;
  reversed: boolean;
} {
  const fp = baseFootprint(m);
  const pts: [number, number][] = fp.points.map(([x, z]) => [
    PLAN.ox + x * PLAN.scale,
    PLAN.oy - z * PLAN.scale,
  ]);
  return { pts, signedArea: fp.signedArea, reversed: fp.reversed };
}

export function drawFootprintInk(ink: B.Ink, m: Mat3): void {
  const { x0, y0, x1, y1, ox, oy } = PLAN;
  const { pts, reversed } = planPolygon(m);

  ink.group("footprint-plan");
  // Plan frame
  B.outline(ink, rectPoly(x0, y0, x1, y1), { w: 1.5, seed: 201 });

  // Light crosshair axes through (ox, oy)
  B.stroke(ink, [[x0 + 10, oy], [x1 - 10, oy]], 0.7, { taper: 4, seed: 202 });
  B.stroke(ink, [[ox, y0 + 10], [ox, y1 - 28]], 0.7, { taper: 4, seed: 203 });

  // Footprint polygon outline
  B.outline(ink, pts, { w: 1.8, seed: 204 });

  // Directional chevrons at each edge midpoint showing vertex winding 1 → 2 → 3 → 4
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 6) continue;
    const ux = dx / len;
    const uy = dy / len;
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const back = 5;
    const wing = 3.5;
    B.stroke(
      ink,
      [
        [mx - ux * back - uy * wing, my - uy * back + ux * wing],
        [mx, my],
        [mx - ux * back + uy * wing, my - uy * back - ux * wing],
      ],
      1.2,
      { taper: 1, seed: 210 + i },
    );
  }

  // Diagonal hatching inside the polygon (denser cross-hatch when reversed)
  B.hatch(ink, [pts], {
    angle: -0.6,
    spacing: reversed ? 6 : 9,
    tone: () => 0.6,
    thr: 0.1,
    wMax: 1.0,
    seed: 220,
  });
  if (reversed) {
    B.hatch(ink, [pts], {
      angle: 0.6,
      spacing: 7,
      tone: () => 0.55,
      thr: 0.1,
      wMax: 0.9,
      seed: 221,
    });
  }
}

export function drawFootprintOverlay(ctx: CanvasRenderingContext2D, m: Mat3): void {
  const { pts, signedArea, reversed } = planPolygon(m);

  if (reversed) {
    const path = B.toPath([pts]);
    const wash = new Wash({ scale: 1 });
    wash.add({
      path,
      polys: [pts],
      color: PIGMENT["linear-algebra"],
      alpha: 0.28,
      spill: 2,
      offset: [1, 1],
      seed: 230,
    });
    wash.draw(ctx, Infinity);
  }

  // Corner numbers 1, 2, 3, 4 nudged outward from centroid
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i][0] - cx;
    const dy = pts[i][1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    const lx = pts[i][0] + (dx / len) * 11;
    const ly = pts[i][1] + (dy / len) * 11 + 4;
    engraveText(ctx, String(i + 1), lx, ly, {
      font: FONTS.roman,
      size: 13,
      weight: 600,
      align: "center",
    });
  }

  const sign = signedArea < -1e-9 ? "−" : "+";
  const mag = Math.abs(signedArea).toFixed(2);
  const label = reversed
    ? `far-side footprint: ${sign}${mag} (reversed)`
    : `base footprint: ${sign}${mag}`;

  engraveText(ctx, label, (PLAN.x0 + PLAN.x1) / 2, PLAN.y1 - 10, {
    font: FONTS.roman,
    italic: reversed,
    size: 15,
    weight: reversed ? 600 : 400,
    align: "center",
    color: reversed ? PIGMENT["linear-algebra"] : undefined,
  });
}
