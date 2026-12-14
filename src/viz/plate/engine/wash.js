// wash.js — Tablet-Sketch off-register chalky colour blocks.
//
// Following Lemo-Opuscar's Tablet Sketch Explainer colour-block rule:
//   · Colour sits strictly UNDER the graphite ink (multiply blend).
//   · Every block is visibly shifted off-register down-right (default [6, 5] world units)
//     with a subtly ragged normal-displaced edge (never vector-sterile, never wet watercolour).
//   · Flat chalky fill perforated only by subtle paper-tooth grain — zero cauliflower backruns,
//     zero dark blur tide-lines, and zero radial bloom wipe motion graphics.
import * as B from './burin.js';
const { noise2, bboxOf } = B;

const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

let grainC = null;
function grainTex() {
  if (grainC) return grainC;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), im = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const n = noise2(x / 1.8, y / 1.8, 3) * 0.6 + noise2(x / 6, y / 6, 4) * 0.4;
    const i = (y * 512 + x) * 4;
    im.data[i + 3] = Math.max(0, n - 0.54) * 255 * 1.15;
  }
  g.putImageData(im, 0, 0);
  grainC = c;
  return c;
}

function raggedPolys(polys, seed = 1, amp = 1.35) {
  if (!polys || !polys.length) return [];
  return polys.map((poly, pi) => {
    if (!poly || poly.length < 3) return poly;
    const out = [];
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = poly[i];
      const [x1, y1] = poly[(i + 1) % n];
      const ex = x1 - x0, ey = y1 - y0;
      const len = Math.hypot(ex, ey) || 1;
      const nx = -ey / len, ny = ex / len;
      const segs = Math.max(1, Math.ceil(len / 18));
      for (let s = 0; s < segs; s++) {
        const u = s / segs;
        const px = x0 + ex * u, py = y0 + ey * u;
        const j = (noise2(px * 0.03, py * 0.03, seed + pi * 7) - 0.5) * 2 * amp;
        out.push([px + nx * j, py + ny * j]);
      }
    }
    return out;
  });
}

function polyPath(polys) {
  const p = new Path2D();
  for (const poly of polys) {
    if (!poly || !poly.length) continue;
    for (let i = 0; i < poly.length; i++) {
      const [x, y] = poly[i];
      if (i) p.lineTo(x, y); else p.moveTo(x, y);
    }
    p.closePath();
  }
  return p;
}

export class Wash {
  constructor({ scale = 1.25 } = {}) { this.items = []; this.k = scale; }

  /**
   * @param {object} [o]
   * @param {Path2D|null} [o.path]
   * @param {any} [o.polys]
   * @param {string} [o.color]
   * @param {number} [o.alpha]
   * @param {readonly number[] | null} [o.origin]
   * @param {number} [o.t0]
   * @param {number} [o.dur]
   * @param {number} [o.spill]
   * @param {readonly number[]} [o.offset]
   * @param {number} [o.seed]
   * @param {number} [o.pool]
   * @param {number} [o.lift]
   * @param {number | null} [o.backruns]
   */
  add({ path = null, polys = null, color = '#f1c04f', alpha = 0.36, origin = null, t0 = 0, dur = 0.01, spill = 0.8, offset = [5.5, 4.5], seed = 1 } = {}) {
    const hasPolys = Array.isArray(polys) && polys.length > 0;
    const bb = hasPolys ? bboxOf(polys) : [0, 0, 1920, 1080];
    const o = origin || [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2];
    const off = (offset && (offset[0] !== 0 || offset[1] !== 0)) ? offset : [5, 4];
    const it = { _path: path, polys, color, alpha: Math.min(0.46, alpha), o, t0, dur, spill, offset: off, seed, bb, cache: null };
    Object.defineProperty(it, 'path', {
      enumerable: true,
      get() {
        if (this.polys && this.polys.length) return this._ragged || (this._ragged = polyPath(raggedPolys(this.polys, this.seed)));
        return this._path;
      },
    });
    this.items.push(it);
    return this;
  }

  _paint(it) {
    const k = this.k, pad = Math.max(8, Math.abs(it.offset[0]) + Math.abs(it.offset[1]) + 8);
    const x0 = it.bb[0] - pad, y0 = it.bb[1] - pad;
    const W = Math.max(1, Math.ceil((it.bb[2] - it.bb[0] + 2 * pad) * k));
    const H = Math.max(1, Math.ceil((it.bb[3] - it.bb[1] + 2 * pad) * k));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const col = hex(it.color);
    g.setTransform(k, 0, 0, k, (-x0 + it.offset[0]) * k, (-y0 + it.offset[1]) * k);
    g.fillStyle = rgba(col);
    g.strokeStyle = rgba(col);
    g.lineJoin = 'round';
    const p2d = it.path;
    if (p2d) {
      g.fill(p2d);
      if (it.spill > 0) { g.lineWidth = Math.min(1.6, it.spill); g.stroke(p2d); }
    }
    // Chalky paper-tooth grain lifted cleanly out of the flat block
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.34;
    const pat = g.createPattern(grainTex(), 'repeat');
    if (pat) { g.fillStyle = pat; g.fillRect(0, 0, W, H); }
    it.cache = { c, x0, y0, w: W / k, h: H / k };
  }

  draw(ctx, _t = Infinity, { k = 1 } = {}) {
    for (const it of this.items) {
      if (!it.cache) this._paint(it);
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = it.alpha * k;
      ctx.drawImage(it.cache.c, it.cache.x0, it.cache.y0, it.cache.w, it.cache.h);
      ctx.restore();
    }
  }
}
