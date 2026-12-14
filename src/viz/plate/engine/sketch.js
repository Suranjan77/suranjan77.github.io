// sketch.js — Hybrid Pen-Plotter + Tablet-Sketch Explainer primitives.
//
// Rules of the sheet:
//   1. No pen, stylus, marker, hand or plotter gantry is ever drawn — only the paper and its marks.
//   2. Static like real paper at rest: zero theatrical draw-in wipes or blooming motion graphics.
//   3. Layers from bottom to top:
//        cream paper (#f3eadb)
//        -> off-register chalky colour blocks (shifted +6, +5 px down-right, ragged edge, multiply)
//        -> light construction graphite (#a8998a, ~55% opacity, overshooting intersections)
//        -> plotted dark graphite strokes & hatching (#382e27)
//        -> coral explaining marks (#dc6a4c: callout arrows, underlines, key findings & tactile handles)
import * as B from './burin.js';
import { PAL, FONTS, engraveText, measure } from './plate.js';

export const SKETCH = {
  paper: PAL.paper,
  graphite: PAL.ink,
  graphiteSoft: PAL.inkSoft,
  construct: '#a8998a',
  coral: '#dc6a4c',
  mustard: '#f1c04f',
  sage: '#9ab39b',
  slate: '#9db0be',
  ochre: '#e2b86b',
  terracotta: '#d98a6c',
  rose: '#d48b8e',
};

/** Displace a polygon outline slightly along edge normals with deterministic low-freq noise (ragged chalk edge). */
export function raggedPoly(poly, { dx = 6, dy = 5, amp = 1.5, step = 16, seed = 1 } = {}) {
  if (!poly || poly.length < 3) return [];
  const out = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % n];
    const ex = x1 - x0, ey = y1 - y0;
    const len = Math.hypot(ex, ey) || 1;
    const nx = -ey / len, ny = ex / len;
    const segs = Math.max(1, Math.ceil(len / step));
    for (let s = 0; s < segs; s++) {
      const u = s / segs;
      const px = x0 + ex * u + dx;
      const py = y0 + ey * u + dy;
      const j = (B.noise2(px * 0.035, py * 0.035, seed) - 0.5) * 2 * amp;
      out.push([px + nx * j, py + ny * j]);
    }
  }
  return out;
}

/** Paint an off-register flat chalky colour block multiplied under graphite lines. */
export function offsetBlock(ctx, poly, color = SKETCH.mustard, { dx = 6, dy = 5, alpha = 0.34, amp = 1.5, seed = 1 } = {}) {
  const pts = raggedPoly(poly, { dx, dy, amp, seed });
  if (pts.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Signature Tablet-Sketch title treatment: off-register mustard block under a key phrase + coral underline. */
export function titleHighlight(ctx, x, y, wordOrWidth, { h = 24, size = 26, track = 0.12, underline = true, seed = 7 } = {}) {
  const w = typeof wordOrWidth === 'string'
    ? measure(ctx, wordOrWidth, { font: FONTS.roman, size, weight: 600, track }).tw + 4
    : wordOrWidth;
  const rect = [[x, y - h * 0.78], [x + w, y - h * 0.78], [x + w, y + h * 0.22], [x, y + h * 0.22]];
  offsetBlock(ctx, rect, SKETCH.mustard, { dx: 5, dy: 4, alpha: 0.42, amp: 1.2, seed });
  if (underline) {
    coralLine(ctx, [[x, y + 7], [x + w + 6, y + 7]], { w: 2.0 });
  }
}

/** Light construction graphite line (with optional drafting overshoot past endpoints). */
export function constructLine(ctx, a, b, { overshoot = 10, dashed = false, alpha = 0.56, w = 0.85 } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  ctx.save();
  ctx.strokeStyle = SKETCH.construct;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(a[0] - ux * overshoot, a[1] - uy * overshoot);
  ctx.lineTo(b[0] + ux * overshoot, b[1] + uy * overshoot);
  ctx.stroke();
  ctx.restore();
}

/** Light construction compass circle or arc. */
export function constructCircle(ctx, cx, cy, r, { a0 = 0, a1 = Math.PI * 2, dashed = false, alpha = 0.5, w = 0.85 } = {}) {
  ctx.save();
  ctx.strokeStyle = SKETCH.construct;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  if (dashed) ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a1);
  ctx.stroke();
  ctx.restore();
}

/** Small drafted registration / origin cross in construction graphite. */
export function constructCross(ctx, x, y, { size = 8, alpha = 0.65 } = {}) {
  constructLine(ctx, [x - size, y], [x + size, y], { overshoot: 0, alpha });
  constructLine(ctx, [x, y - size], [x, y + size], { overshoot: 0, alpha });
}

/** Subtle plotted coordinate construction grid with slight edge overshoots. */
export function constructGrid(ctx, [x0, y0, x1, y1], stepX, stepY = stepX, { alpha = 0.34, overshoot = 6 } = {}) {
  for (let x = x0; x <= x1 + 0.5; x += stepX) {
    constructLine(ctx, [x, y0], [x, y1], { overshoot, alpha, w: 0.7 });
  }
  for (let y = y0; y <= y1 + 0.5; y += stepY) {
    constructLine(ctx, [x0, y], [x1, y], { overshoot, alpha, w: 0.7 });
  }
}

/** Explaining stroke in coral accent pencil (#dc6a4c). */
export function coralLine(ctx, pts, { w = 2.1, dashed = false, alpha = 0.92 } = {}) {
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = SKETCH.coral;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dashed) ctx.setLineDash([6, 5]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

/** Coral explaining leader arrow from `from` -> `to` (optional quadratic curve bow). */
export function coralArrow(ctx, from, to, { w = 1.9, head = 9, curve = 0, alpha = 0.92 } = {}) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const mx = (from[0] + to[0]) / 2 + nx * curve;
  const my = (from[1] + to[1]) / 2 + ny * curve;
  const tx = to[0] - mx, ty = to[1] - my;
  const ang = Math.atan2(ty, tx);

  ctx.save();
  ctx.strokeStyle = SKETCH.coral;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(from[0], from[1]);
  if (Math.abs(curve) > 0.5) ctx.quadraticCurveTo(mx, my, to[0], to[1]);
  else ctx.lineTo(to[0], to[1]);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(to[0] - head * Math.cos(ang - 0.42), to[1] - head * Math.sin(ang - 0.42));
  ctx.lineTo(to[0], to[1]);
  ctx.lineTo(to[0] - head * Math.cos(ang + 0.42), to[1] - head * Math.sin(ang + 0.42));
  ctx.stroke();
  ctx.restore();
}

/** Margin callout note in open paper space with a short coral leader arrow to the subject. */
export function coralCallout(ctx, targetPt, notePt, lines, { align = 'left', size = 16, curve = 14, italic = true } = {}) {
  const list = Array.isArray(lines) ? lines : [lines];
  const padX = align === 'right' ? -8 : align === 'left' ? 8 : 0;
  list.forEach((line, i) => {
    engraveText(ctx, line, notePt[0] + padX, notePt[1] + 5 + i * (size + 5), {
      font: FONTS.roman,
      size,
      italic,
      weight: i === 0 ? 600 : 400,
      align,
      color: i === 0 ? SKETCH.coral : PAL.ink,
    });
  });
  const arrowStart = [
    notePt[0] + (align === 'right' ? -24 : align === 'left' ? 24 : 0),
    notePt[1] + list.length * (size + 5) + 4,
  ];
  coralArrow(ctx, arrowStart, targetPt, { w: 1.6, head: 7.5, curve });
}

/** High-affordance tactile handle mark (UI/UX Pro Max: clear interactive target, zero pen/stylus icon). */
export function sketchHandle(ctx, x, y, { active = false, r = 9.5, color = SKETCH.coral } = {}) {
  const ring = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ring.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  offsetBlock(ctx, ring, active ? SKETCH.coral : SKETCH.mustard, { dx: 3.5, dy: 3, alpha: active ? 0.52 : 0.42, amp: 0.8, seed: 11 });
  ctx.save();
  ctx.fillStyle = PAL.paper;
  ctx.strokeStyle = active ? color : PAL.ink;
  ctx.lineWidth = active ? 2.4 : 1.9;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, active ? 3.6 : 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
