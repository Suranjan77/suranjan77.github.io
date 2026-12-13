/**
 * draw-ledger.ts — the right-margin brass ledger:
 *   - ᾱ(t) curves for linear and cosine schedules with the ᾱ = 0.5 halfway line,
 *   - brass schedule selector lever switching linear and cosine,
 *   - small SNR dial with logarithmic scale and live needle,
 *   - plain-English status line for screen readers.
 */
import { alphaBar, snr, type Schedule } from "@/viz/kit/math/diffusion";
import { B, PAL, borderInk } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { halfwayTime } from "./model";

export interface LedgerDraw {
  frame: readonly [number, number, number, number];
  chart: readonly [number, number, number, number];
  lever: {
    pivot: readonly [number, number];
    linear: readonly [number, number];
    cosine: readonly [number, number];
  };
  snr: {
    centre: readonly [number, number];
    radius: number;
  };
}

/** Cuts the static brass ledger frame, chart axes and halfway rule into `ink`. */
export function drawLedgerFrame(ink: B.Ink, o: LedgerDraw): void {
  const [fx0, fy0, fx1, fy1] = o.frame;
  const [cx0, cy0, cx1, cy1] = o.chart;

  ink.group("ledgerFrame");
  borderInk(ink, [fx0, fy0, fx1, fy1]);

  ink.group("chartAxes");
  B.stroke(ink, [[cx0, cy0], [cx0, cy1], [cx1, cy1]], 1.8);
  // Horizontal rule at ᾱ = 0.5 (equal signal and noise)
  const midY = (cy0 + cy1) / 2;
  for (let i = 0; i < 18; i++) {
    const sx = cx0 + (i / 18) * (cx1 - cx0);
    const ex = cx0 + ((i + 0.55) / 18) * (cx1 - cx0);
    ink.add([[sx, midY], [ex, midY]], 0.9);
  }
  // Axis ticks along t = 0, 0.25, 0.5, 0.75, 1
  for (let i = 0; i <= 4; i++) {
    const tx = cx0 + (i / 4) * (cx1 - cx0);
    ink.add([[tx, cy1], [tx, cy1 + 7]], 1.1);
  }
}

function drawCurve(
  ctx: CanvasRenderingContext2D,
  schedule: Schedule,
  chart: readonly [number, number, number, number],
  active: boolean,
): void {
  const [x0, y0, x1, y1] = chart;
  ctx.save();
  ctx.strokeStyle = active ? PIGMENT.diffusion : PAL.ink;
  ctx.lineWidth = active ? 2.8 : 1.1;
  if (!active) ctx.setLineDash([5, 5]);
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    const px = x0 + u * (x1 - x0);
    const py = y1 - alphaBar(schedule, u) * (y1 - y0);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the live ledger elements on `ctx`: both ᾱ(t) curves, current t needle,
 * halfway crossing dot, schedule selector lever, and the small SNR dial.
 */
export function drawLedgerDynamic(
  ctx: CanvasRenderingContext2D,
  t: number,
  schedule: Schedule,
  o: LedgerDraw,
): void {
  const [x0, y0, x1, y1] = o.chart;

  ctx.save();
  ctx.lineCap = "round";

  // Both schedule curves; active schedule is heavier and stained in verdigris
  drawCurve(ctx, "linear", o.chart, schedule === "linear");
  drawCurve(ctx, "cosine", o.chart, schedule === "cosine");

  // Halfway dot on the active curve at halfwayTime(schedule)
  const tHalf = halfwayTime(schedule);
  const hx = x0 + tHalf * (x1 - x0);
  const hy = (y0 + y1) / 2;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
  ctx.stroke();

  // Current t vertical cursor and dot on active curve
  const u = Math.max(0, Math.min(1, t));
  const curX = x0 + u * (x1 - x0);
  const curA = alphaBar(schedule, u);
  const curY = y1 - curA * (y1 - y0);
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(curX, y0);
  ctx.lineTo(curX, y1);
  ctx.stroke();

  ctx.fillStyle = PIGMENT.diffusion;
  ctx.beginPath();
  ctx.arc(curX, curY, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Schedule selector lever
  const [px, py] = o.lever.pivot;
  const [lx, ly] = o.lever.linear;
  const [rx, ry] = o.lever.cosine;
  const [ax, ay] = schedule === "linear" ? o.lever.linear : o.lever.cosine;

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lx, ly, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rx, ry, 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = PIGMENT.diffusion;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ax, ay, 9, 0, Math.PI * 2);
  ctx.stroke();

  // Small SNR dial (log10(SNR) mapped from -3 to +2 across -3π/4 to +π/4)
  const [sx, sy] = o.snr.centre;
  const sr = o.snr.radius;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(sx, sy, sr - 8, 0, Math.PI * 2);
  ctx.stroke();

  const dialFrom = -Math.PI * 1.15;
  const dialTo = Math.PI * 0.15;
  for (let i = 0; i <= 5; i++) {
    const a = dialFrom + (i / 5) * (dialTo - dialFrom);
    ctx.lineWidth = i === 3 ? 1.8 : 1.0; // i === 3 is log10(SNR) = 0 -> SNR = 1
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * (sr - 14), sy + Math.sin(a) * (sr - 14));
    ctx.lineTo(sx + Math.cos(a) * (sr - 3), sy + Math.sin(a) * (sr - 3));
    ctx.stroke();
  }

  const sVal = snr(schedule, u);
  const logS = Math.max(-3, Math.min(2, Math.log10(Math.max(1e-4, sVal))));
  const snrNorm = (logS + 3) / 5;
  const needleA = dialFrom + snrNorm * (dialTo - dialFrom);
  ctx.strokeStyle = PIGMENT.diffusion;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + Math.cos(needleA) * (sr - 16), sy + Math.sin(needleA) * (sr - 16));
  ctx.stroke();

  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Formats SNR cleanly for canvas and screen-reader readouts. */
export function formatSnr(schedule: Schedule, t: number): string {
  if (t <= 0.001) return "high";
  const s = snr(schedule, t);
  if (s >= 100) return String(Math.round(s));
  if (s >= 1) return s.toFixed(1);
  if (s >= 0.01) return s.toFixed(2);
  return "< 0.01";
}

/** Plain-English live status line for screen readers. */
export function statusLine(t: number, schedule: Schedule): string {
  const a = alphaBar(schedule, t);
  const beds =
    a >= 0.72
      ? "the beds read as three crisp shapes"
      : a >= 0.2
        ? "the beds read as three soft shapes"
        : a >= 0.03
          ? "the shapes are mostly lost in noise"
          : "the beds read as one round mound of static";
  return `t = ${t.toFixed(2)}, ${schedule}; signal-to-noise ${formatSnr(schedule, t)}; ${beds}`;
}
