import type { Vec2 } from "@/viz/kit/math/vec";
import { B, borderInk, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { LAYOUT, benchToWorld } from "./layout";
import { OUTLIER_INDEX, knobsFromLine, predict, type Line } from "./model";

function circlePoly(cx: number, cy: number, r: number, segs = 28): number[][] {
  return Array.from({ length: segs }, (_, i) => {
    const a = (i / segs) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

function rectPath(x0: number, y0: number, x1: number, y1: number): Path2D {
  const p = new Path2D();
  p.moveTo(x0, y0);
  p.lineTo(x1, y0);
  p.lineTo(x1, y1);
  p.lineTo(x0, y1);
  p.closePath();
  return p;
}

function circlePath(cx: number, cy: number, r: number, segs = 32): Path2D {
  const p = new Path2D();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

/** Static bench frame: bordered slab, engraved girth and age rules with ticks. */
export function drawBenchFrame(ink: B.Ink): void {
  const [x0, y0, x1, y1] = LAYOUT.bench;
  const [ox, oy] = LAYOUT.benchOrigin;
  const s = LAYOUT.benchScale;

  ink.group("bench-frame");
  borderInk(ink, [x0, y0, x1, y1], { gap: 6 });

  // Subtle horizontal plank seams across the inspection bench top.
  for (let py = y0 + 96; py < y1 - 40; py += 96) {
    B.stroke(ink, [[x0 + 12, py], [x1 - 12, py]], 0.35);
  }

  // Bottom rule ("girth") and left rule ("age, rings").
  const xEnd = ox + LAYOUT.benchRange.xMax * s;
  const yTop = oy - LAYOUT.benchRange.yMax * s;
  B.stroke(ink, [[ox, oy], [xEnd, oy]], 1.4);
  B.stroke(ink, [[ox, oy], [ox, yTop]], 1.4);

  for (let gx = 0; gx <= LAYOUT.benchRange.xMax; gx += 1) {
    const wx = ox + gx * s;
    const tick = gx % 2 === 0 ? 9 : 5;
    B.stroke(ink, [[wx, oy], [wx, oy + tick]], gx % 2 === 0 ? 1.1 : 0.7);
  }
  for (let ay = 0; ay <= LAYOUT.benchRange.yMax; ay += 1) {
    const wy = oy - ay * s;
    B.stroke(ink, [[ox - 9, wy], [ox, wy]], 1.1);
  }
}

export interface BenchDynamicState {
  readonly rounds: readonly Vec2[];
  readonly line: Line;
  readonly trail: readonly Line[];
}

/** Dynamic bench elements: inlaid residual squares, chalk step-marks, tree rounds, brass straightedge, ivory knobs. */
export function drawBenchDynamic(ink: B.Ink, wash: Wash | null, state: BenchDynamicState): void {
  const { rounds, line, trail } = state;
  const [bx0, by0, bx1, by1] = LAYOUT.bench;
  const pad = 12;

  // 1. Residual squares of inlaid wood — drawn to scale (equal units on both axes).
  ink.group("bench-squares");
  rounds.forEach((pt, idx) => {
    const [wx, wy] = benchToWorld(pt);
    const yHat = predict(line, pt[0]);
    const [, wyHat] = benchToWorld([pt[0], yHat]);
    const side = Math.abs(wy - wyHat);
    if (side < 2) return;

    const top = Math.max(by0 + pad, Math.min(wy, wyHat));
    const bot = Math.min(by1 - pad, Math.max(wy, wyHat));
    const dir = pt[0] > 8.5 ? -1 : 1; // keep rightmost squares inside the bench
    const sx0 = Math.max(bx0 + pad, Math.min(wx, wx + dir * side));
    const sx1 = Math.min(bx1 - pad, Math.max(wx, wx + dir * side));
    if (sx1 - sx0 < 2 || bot - top < 2) return;

    const poly = [[sx0, top], [sx1, top], [sx1, bot], [sx0, bot]];
    const isOutlier = idx === OUTLIER_INDEX;
    B.outline(ink, poly, { w: isOutlier ? 1.7 : 1.0, light: [-0.6, -0.7], seed: idx + 11 });
    B.hatch(ink, [poly], {
      angle: isOutlier ? -0.55 : 0.35,
      spacing: isOutlier ? 5.5 : 8,
      tone: () => (isOutlier ? 0.48 : 0.28),
      thr: 0.1,
      wMax: isOutlier ? 1.1 : 0.75,
      seed: idx + 31,
    });

    if (wash) {
      wash.add({
        path: rectPath(sx0, top, sx1, bot),
        polys: [poly],
        color: isOutlier ? PIGMENT["classical-ml"] : PIGMENT.buff,
        alpha: isOutlier ? 0.36 : 0.24,
        t0: 0,
        dur: 0.01,
        spill: 1.5,
        offset: [1, 1],
        seed: idx + 5,
      });
    }
  });

  // 2. Chalk step-marks from gradient descent walks.
  ink.group("bench-trail");
  for (const prev of trail) {
    const [kL, kR] = knobsFromLine(prev, LAYOUT.knobX[0], LAYOUT.knobX[1]);
    const [x0, y0] = benchToWorld(kL);
    const [x1, y1] = benchToWorld(kR);
    const segs = 18;
    for (let i = 0; i < segs; i += 2) {
      const u0 = i / segs;
      const u1 = (i + 1) / segs;
      const px0 = x0 + (x1 - x0) * u0;
      const py0 = Math.max(by0 + pad, Math.min(by1 - pad, y0 + (y1 - y0) * u0));
      const px1 = x0 + (x1 - x0) * u1;
      const py1 = Math.max(by0 + pad, Math.min(by1 - pad, y0 + (y1 - y0) * u1));
      B.stroke(ink, [[px0, py0], [px1, py1]], 0.7);
    }
  }

  // 3. Tree rounds — concentric carved rings proportional to age, rust-rimmed for the outlier.
  ink.group("bench-rounds");
  rounds.forEach((pt, idx) => {
    const [wx, wy] = benchToWorld(pt);
    const isOutlier = idx === OUTLIER_INDEX;
    const outerR = isOutlier ? 21 : 13 + Math.min(6, pt[1] * 1.1);
    const rings = Math.max(3, Math.round(pt[1] * 2.2));

    const outer = circlePoly(wx, wy, outerR, 28);
    B.outline(ink, outer, { w: isOutlier ? 2.4 : 1.7, light: [-0.6, -0.7], seed: idx + 50 });
    for (let r = 1; r < rings; r++) {
      const rad = (outerR * r) / rings;
      if (rad < 2.2) continue;
      B.outline(ink, circlePoly(wx, wy, rad, 20), { w: 0.55, vary: 0.25, seed: idx * 7 + r });
    }
    // Pith dot at centre.
    B.outline(ink, circlePoly(wx, wy, 1.5, 10), { w: 1.1 });

    if (isOutlier && wash) {
      wash.add({
        path: circlePath(wx, wy, outerR + 3),
        polys: [circlePoly(wx, wy, outerR + 3, 28)],
        color: PIGMENT["classical-ml"],
        alpha: 0.45,
        t0: 0,
        dur: 0.01,
        spill: 2,
        offset: [1, 1],
        seed: 91,
      });
    }
  });

  // 4. Brass straightedge with bevelled face and two ivory knobs.
  ink.group("bench-edge");
  const [kL, kR] = knobsFromLine(line, LAYOUT.knobX[0], LAYOUT.knobX[1]);
  const [lx, ly] = benchToWorld(kL);
  const [rx, ry] = benchToWorld(kR);
  const dx = rx - lx;
  const dy = ry - ly;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const bevel = 4.5;

  // Main working edge + bevelled brass spine.
  B.stroke(ink, [[lx, ly], [rx, ry]], 2.6);
  B.stroke(ink, [[lx + nx * bevel, ly + ny * bevel], [rx + nx * bevel, ry + ny * bevel]], 1.2);
  B.stroke(ink, [[lx, ly], [lx + nx * bevel, ly + ny * bevel]], 1.2);
  B.stroke(ink, [[rx, ry], [rx + nx * bevel, ry + ny * bevel]], 1.2);

  // Two ivory knobs at the straightedge's ends.
  for (const [kx, ky] of [[lx, ly], [rx, ry]]) {
    B.outline(ink, circlePoly(kx, ky, 12, 24), { w: 2.0, light: [-0.6, -0.7] });
    B.outline(ink, circlePoly(kx, ky, 6.5, 18), { w: 0.8 });
    B.outline(ink, circlePoly(kx, ky, 1.8, 10), { w: 1.2 });
  }
}

/** Engraved bench title and axis rules lettering (non-cut canvas text). */
export function drawBenchLabels(ctx: CanvasRenderingContext2D): void {
  const [ox, oy] = LAYOUT.benchOrigin;
  const s = LAYOUT.benchScale;

  engraveText(ctx, "THE BENCH OF ROUNDS", LAYOUT.benchTitle[0], LAYOUT.benchTitle[1], {
    font: FONTS.roman,
    size: 20,
    track: 0.14,
  });

  engraveText(ctx, "girth", ox + 6 * s, oy + 36, {
    font: FONTS.roman,
    size: 14,
    italic: true,
    track: 0.06,
  });

  for (let gx = 0; gx <= LAYOUT.benchRange.xMax; gx += 2) {
    engraveText(ctx, String(gx), ox + gx * s, oy + 23, {
      font: FONTS.roman,
      size: 12,
    });
  }

  for (let ay = 1; ay <= LAYOUT.benchRange.yMax; ay += 1) {
    engraveText(ctx, `${ay * 10}`, ox - 20, oy - ay * s + 4, {
      font: FONTS.roman,
      size: 12,
      align: "right",
    });
  }

  ctx.save();
  ctx.translate(LAYOUT.bench[0] + 24, (LAYOUT.bench[1] + LAYOUT.bench[3]) / 2);
  ctx.rotate(-Math.PI / 2);
  engraveText(ctx, "age, rings", 0, 0, {
    font: FONTS.roman,
    size: 14,
    italic: true,
    track: 0.06,
  });
  ctx.restore();
}
