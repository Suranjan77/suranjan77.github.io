import { B, FONTS, Wash, engraveText } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { OXIDE_RED } from "./draw-shadow-panel";

export const STRIP = {
  x0: 210,
  y0: 805,
  x1: 850,
  y1: 849,
  midX: 530,
  scale: 64,
  valueAt: [530, 895] as const,
};

function polyPath(poly: readonly (readonly [number, number])[]): Path2D | undefined {
  if (typeof Path2D === "undefined") return undefined;
  const p = new Path2D();
  for (let i = 0; i < poly.length; i++) {
    const [x, y] = poly[i];
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

export function formatDot(v: number): string {
  if (Math.abs(v) < 0.005) return "0";
  return v < 0 ? `\u2212${Math.abs(v).toFixed(2)}` : v.toFixed(2);
}

const clampX = (x: number) => Math.max(STRIP.x0, Math.min(STRIP.x1, x));

export function stripSegments(
  a: readonly [number, number],
  b: readonly [number, number],
): { p1: [number, number]; p2: [number, number]; total: number } {
  const t1 = a[0] * b[0];
  const t2 = a[1] * b[1];
  const end1 = clampX(STRIP.midX + t1 * STRIP.scale);
  const end2 = clampX(end1 + t2 * STRIP.scale);
  return {
    p1: [STRIP.midX, end1],
    p2: [end1, end2],
    total: t1 + t2,
  };
}

export function drawComponentStrip(
  ink: B.Ink,
  wash: Wash,
  a: readonly [number, number],
  b: readonly [number, number],
): void {
  const bar: [number, number][] = [
    [STRIP.x0, STRIP.y0],
    [STRIP.x1, STRIP.y0],
    [STRIP.x1, STRIP.y1],
    [STRIP.x0, STRIP.y1],
  ];
  B.outline(ink, bar, { w: 1.2 });
  B.stroke(ink, [[STRIP.midX, STRIP.y0 - 4], [STRIP.midX, STRIP.y1 + 4]], 1.2);

  const { p1, p2 } = stripSegments(a, b);
  for (const [xs, xe] of [p1, p2]) {
    if (Math.abs(xe - xs) < 1) continue;
    const left = Math.min(xs, xe);
    const right = Math.max(xs, xe);
    const neg = xe < xs;
    const poly: [number, number][] = [
      [left, STRIP.y0 + 4],
      [right, STRIP.y0 + 4],
      [right, STRIP.y1 - 4],
      [left, STRIP.y1 - 4],
    ];
    wash.add({
      path: polyPath(poly),
      polys: [poly],
      color: neg ? OXIDE_RED : PIGMENT["linear-algebra"],
      alpha: neg ? 0.34 : 0.28,
      t0: 0,
      dur: 0.01,
    });
    B.outline(ink, poly, { w: 1.0 });
    if (neg) {
      B.hatch(ink, [poly], { angle: Math.PI / 4, spacing: 7, tone: () => 0.7, wMax: 0.9, seed: 3 });
      B.hatch(ink, [poly], { angle: -Math.PI / 4, spacing: 7, tone: () => 0.7, wMax: 0.9, seed: 4 });
    }
  }
}

export function drawStripLabels(ctx: CanvasRenderingContext2D, dotVal: number): void {
  engraveText(ctx, "a₁b₁ + a₂b₂", STRIP.x0, STRIP.y0 - 11, {
    font: FONTS.roman,
    size: 26,
    italic: true,
    align: "left",
  });
  engraveText(ctx, formatDot(dotVal), STRIP.valueAt[0], STRIP.valueAt[1], {
    font: FONTS.roman,
    size: 32,
    weight: 600,
    align: "center",
  });
}
