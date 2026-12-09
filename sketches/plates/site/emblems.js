// emblems.js: one small engraved emblem per track, drawn with the kit's engine into <canvas data-emblem data-track>.
// Wash first (track pigment, laid a little off register and spilling past the line), then the burin on top.
import { B, engraveShape } from '../../../src/viz/plate/engine/index.js';

const PIGMENT = {
  probability: '#c8912e', 'linear-algebra': '#b4505a', calculus: '#6f8a3a', 'classical-ml': '#c4512f',
  'deep-learning': '#3f4f7a', diffusion: '#4f8f80', llms: '#3f5fa8', optimisation: '#a35a2e',
};
const LIGHT = [-0.55, -0.6];

// each emblem works in a 100 x 100 box and returns { parts: [svg path | {polys}], lines: [[pts]], dots: polys }
const EMBLEMS = {
  bell: () => ({
    parts: ['M8 82 C 28 82, 34 22, 50 22 C 66 22, 72 82, 92 82 Z'],
    lines: [[[4, 82], [96, 82]]],
  }),
  basis: () => ({
    parts: ['M16 80 L56 80 L84 32 L44 32 Z'],
    lines: [[[16, 80], [10, 90]], [[16, 80], [16, 12]]],
  }),
  tangent: () => ({
    parts: ['M12 82 Q 50 -8 88 82 Z'],
    lines: [[[14, 66], [48, 26]], [[4, 82], [96, 82]]],
  }),
  margin: () => ({
    parts: ['M10 64 L58 14 L74 28 L26 80 Z', ...[[22, 34], [36, 24], [14, 50]].map(([x, y]) => (B.ellipse(x, y, 5.5, 5.5))),
      ...[[70, 66], [84, 50], [60, 84]].map(([x, y]) => (B.ellipse(x, y, 5.5, 5.5)))],
    lines: [],
  }),
  layers: () => ({
    parts: [0, 1, 2].map(k => `M10 ${78 - k * 20} L50 ${90 - k * 20} L90 ${78 - k * 20} L50 ${66 - k * 20} Z`),
    lines: [],
  }),
  noise: () => ({ parts: [], lines: [], dots: B.ellipse(50, 50, 40, 40).polys, region: B.ellipse(50, 50, 40, 40).path }),
  tokens: () => ({
    parts: [[6, 26], [38, 40], [70, 20]].map(([x, y], i) => `M${x} ${y} L${x + 24} ${y} L${x + 24} ${y + 34 + i * 4} L${x} ${y + 34 + i * 4} Z`),
    lines: [],
  }),
  swarm: () => ({
    parts: [[24, 30, 7], [48, 20, 5], [70, 36, 8], [34, 58, 6], [60, 62, 7], [82, 70, 5], [20, 82, 5], [48, 84, 6]]
      .map(([x, y, r]) => (B.ellipse(x, y, r, r * 0.8, -0.5))),
    lines: [[[24, 30], [12, 40]], [[70, 36], [58, 46]]],
  }),
};

function drawEmblem(cv) {
  const kind = cv.dataset.emblem, color = PIGMENT[cv.dataset.track] || '#a35a2e';
  const css = cv.clientWidth || +cv.getAttribute('width') || 96, dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
  cv.width = Math.round(css * dpr); cv.height = Math.round(css * dpr);
  const ctx = cv.getContext('2d'), s = cv.width / 100;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.clearRect(0, 0, 100, 100);
  const e = (EMBLEMS[kind] || EMBLEMS.bell)();
  const ink = new B.Ink();
  const wash = [];
  e.parts.forEach((p, i) => {
    const r = engraveShape(p, { light: LIGHT, spacing: 2.5, wMax: 1.15, outlineW: 1.25, ink, g: 'p' + i, seed: 3 + i, style: kind === 'layers' || kind === 'tokens' ? 'hatch' : 'contour', angle: -0.7 });
    wash.push(r.shape.path);
    for (const g of ['ol', 'h1', 'h2', 'h3']) ink.instant('p' + i + g);
  });
  ink.group('x');
  for (const l of e.lines) B.stroke(ink, l, 1.1);
  if (e.dots) B.stipple(ink, e.dots, { density: 0.07, tone: () => 0.85, r: 0.75, seed: 7, thr: 0.1 });
  ink.instant('x');
  // the wash: flat, transparent, a hair off register, spilling past the line
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = color; ctx.globalAlpha = 0.5; ctx.lineJoin = 'round';
  ctx.translate(1.3, 1.1);
  const paths = e.region ? [e.region] : wash;
  for (const p of paths) { ctx.fill(p); ctx.strokeStyle = color; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.28; ctx.stroke(p); ctx.globalAlpha = 0.5; }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ink.draw(ctx, Infinity, { view: null }); ctx.restore();
}

export function drawAll() { document.querySelectorAll('canvas[data-emblem]').forEach(drawEmblem); document.documentElement.dataset.emblems = 'ready'; }
if (document.fonts?.ready) document.fonts.ready.then(drawAll); else drawAll();
