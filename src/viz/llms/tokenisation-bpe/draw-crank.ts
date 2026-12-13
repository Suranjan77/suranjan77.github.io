/**
 * draw-crank.ts — the merge crank at the furnace's head (notches 0 to 16)
 * and the return lever beside it that resets the galley to loose letters.
 */
import { B, engraveText, FONTS, PAL } from "@/viz/plate/engine/index.js";
import { MAX_MERGES } from "./model";

export interface CrankSpec {
  pivot: readonly [number, number];
  radius: number;
  startAngle: number; // angle for notch 0 (lower)
  endAngle: number;   // angle for notch 16 (upper)
  returnAt: readonly [number, number];
}

/** Map normalized pull p ∈ [0, 1] onto the crank's arc in world coordinates. */
export function crankPoint(p: number, spec: CrankSpec): [number, number] {
  const clamped = Math.max(0, Math.min(1, p));
  const a = spec.startAngle + clamped * (spec.endAngle - spec.startAngle);
  return [
    spec.pivot[0] + Math.cos(a) * spec.radius,
    spec.pivot[1] + Math.sin(a) * spec.radius,
  ];
}

/**
 * Cut the static notched quadrant plate and return-lever housing into `ink`.
 * Cut once at mount.
 */
export function drawCrankFrame(ink: B.Ink, spec: CrankSpec): void {
  const [px, py] = spec.pivot;
  const rOut = spec.radius + 14;
  const rIn = spec.radius - 16;

  ink.group("crank-quadrant");
  // Outer and inner quadrant arcs
  const outerArc: [number, number][] = [];
  const innerArc: [number, number][] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const a = spec.startAngle + (i / steps) * (spec.endAngle - spec.startAngle);
    outerArc.push([px + Math.cos(a) * rOut, py + Math.sin(a) * rOut]);
    innerArc.push([px + Math.cos(a) * rIn, py + Math.sin(a) * rIn]);
  }
  B.stroke(ink, outerArc, 2.2);
  B.stroke(ink, innerArc, 1.3);
  B.stroke(ink, [outerArc[0], innerArc[0]], 1.6);
  B.stroke(ink, [outerArc[steps], innerArc[steps]], 1.6);

  // 17 engraved notches (0..16)
  for (let n = 0; n <= MAX_MERGES; n++) {
    const a = spec.startAngle + (n / MAX_MERGES) * (spec.endAngle - spec.startAngle);
    const major = n % 4 === 0;
    const len = major ? 13 : 7;
    ink.add(
      [
        [px + Math.cos(a) * (rOut - len), py + Math.sin(a) * (rOut - len)],
        [px + Math.cos(a) * rOut, py + Math.sin(a) * rOut],
      ],
      major ? 1.8 : 1.0,
    );
  }

  // Pivot bracket
  const hub: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    hub.push([px + Math.cos(a) * 16, py + Math.sin(a) * 16]);
  }
  B.outline(ink, hub, { w: 2.0, seed: 81 });

  // Return lever bracket at spec.returnAt
  ink.group("return-lever");
  const [rx, ry] = spec.returnAt;
  const base: [number, number][] = [
    [rx - 26, ry + 18],
    [rx + 26, ry + 18],
    [rx + 30, ry + 34],
    [rx - 30, ry + 34],
  ];
  B.outline(ink, base, { w: 1.9, light: [-0.6, -0.7], seed: 82 });
  B.hatch(ink, [base], { angle: -0.6, spacing: 5, tone: () => 0.45, thr: 0.1, wMax: 0.9, seed: 83 });
}

/**
 * Draw the live moving crank arm, grip knob, notch numerals, and return lever
 * handle on canvas every painted frame.
 */
export function drawCrankLive(
  ctx: CanvasRenderingContext2D,
  p: number,
  merges: number,
  returnPressed: boolean,
  spec: CrankSpec,
): void {
  const [px, py] = spec.pivot;
  const [hx, hy] = crankPoint(p, spec);

  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.fillStyle = PAL.ink;
  ctx.lineCap = "round";

  // Lever shaft from pivot to grip
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(hx, hy);
  ctx.stroke();

  // Inner highlight line along the shaft
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = PAL.paper;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(hx, hy);
  ctx.stroke();

  // Pivot pin
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fill();

  // Crank grip handle (double ring + core dot)
  ctx.fillStyle = PAL.paper;
  ctx.beginPath();
  ctx.arc(hx, hy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(hx, hy, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(hx, hy, 8.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(hx, hy, 3, 0, Math.PI * 2);
  ctx.fill();

  // Return lever arm and latch knob
  const [rx, ry] = spec.returnAt;
  const tipX = rx + (returnPressed ? 14 : -10);
  const tipY = ry - (returnPressed ? 14 : 26);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(rx, ry + 18);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = PAL.paper;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(rx, ry + 18, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Notch numerals (0, 4, 8, 12, 16) along the outer rim
  const labelR = spec.radius + 32;
  for (const n of [0, 4, 8, 12, 16]) {
    const a = spec.startAngle + (n / MAX_MERGES) * (spec.endAngle - spec.startAngle);
    const lx = px + Math.cos(a) * labelR;
    const ly = py + Math.sin(a) * labelR + 5;
    engraveText(ctx, String(n), lx, ly, {
      font: FONTS.roman,
      size: 14,
      weight: n === merges ? 600 : 500,
      track: 0.04,
      align: "center",
    });
  }

  engraveText(ctx, `MERGE CRANK · ${merges}`, px - 20, py + 94, {
    font: FONTS.roman,
    size: 15,
    weight: 600,
    track: 0.12,
    align: "center",
  });

  engraveText(ctx, "RETURN", rx, ry + 56, {
    font: FONTS.roman,
    size: 13,
    weight: 600,
    track: 0.14,
    align: "center",
  });
}
