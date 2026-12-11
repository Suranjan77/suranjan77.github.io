// point.js — a point the reader drags anywhere inside a box the lesson chooses, such as a walker on
// a map. Its value is [x, y] in world units, each axis eased by the pull.js spring.
//
// This is path.js's sibling: the keys live on a hidden proxy element (a div[role=slider] the
// registry keeps in the overlay), and the control plugs into the K1 registry.
//
// opts: bounds (required, [x0, y0, x1, y1]), label (required), valueText?, init (default: the centre
// of bounds), grab = 70 (world units), k = 90, damping = 1 (the spring, as in path.js),
// draw = true (false: the lesson draws its own mark).
import { PAL } from '../engine/plate.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createPoint(sheet, opts = {}) {
  const { bounds, label, valueText = null, init = null, grab = 70, k = 90, damping = 1, draw: drawMark = true } = opts;
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) throw new TypeError('createPoint needs bounds: [x0, y0, x1, y1]');
  const [x0, y0, x1, y1] = bounds;
  const cc = 2 * Math.sqrt(k) * damping;
  const clampPt = ([x, y]) => [clamp(x, x0, x1), clamp(y, y0, y1)];
  let cur = clampPt(init ?? [(x0 + x1) / 2, (y0 + y1) / 2]), target = cur;
  let velX = 0, velY = 0;
  let dragging = false;
  const listeners = new Set();

  const emit = () => { for (const fn of listeners) fn(cur); };

  // The proxy: a hidden slider the registry keeps in the overlay; the reader's keys land here.
  const proxy = document.createElement('div');
  proxy.className = 'plate-control';
  proxy.setAttribute('role', 'slider');
  proxy.setAttribute('tabindex', '0');
  proxy.setAttribute('aria-label', label);
  proxy.setAttribute('aria-roledescription', '2D handle');
  proxy.setAttribute('aria-valuemin', '0');
  proxy.setAttribute('aria-valuemax', '100');
  proxy.style.position = 'absolute';
  proxy.style.width = '44px';
  proxy.style.height = '44px';
  proxy.style.margin = '-22px 0 0 -22px';
  proxy.style.pointerEvents = 'none';
  function sync() {
    const { ox, oy, scale } = sheet.layout;
    proxy.style.left = `${ox + cur[0] * scale}px`;
    proxy.style.top = `${oy + cur[1] * scale}px`;
    proxy.setAttribute('aria-valuenow', String(Math.round(100 * (cur[0] - x0) / (x1 - x0))));
    proxy.setAttribute('aria-valuetext', valueText ? valueText(cur) : `${Math.round(cur[0])}, ${Math.round(cur[1])}`);
  }
  sync();

  function setTarget(v, instant = false) {
    target = clampPt(v);
    if (instant || sheet.reduced) { cur = [...target]; velX = 0; velY = 0; }
    emit(); sync(); sheet.invalidate();
  }
  const onKeyDown = e => {
    const dx = (x1 - x0) * (e.shiftKey ? 0.15 : 0.04), dy = (y1 - y0) * (e.shiftKey ? 0.15 : 0.04);
    let v = null;
    if (e.key === 'ArrowRight') v = [target[0] + dx, target[1]];
    else if (e.key === 'ArrowLeft') v = [target[0] - dx, target[1]];
    else if (e.key === 'ArrowDown') v = [target[0], target[1] + dy];
    else if (e.key === 'ArrowUp') v = [target[0], target[1] - dy];
    else return;
    e.preventDefault();
    setTarget(v);
  };
  proxy.addEventListener('keydown', onKeyDown);

  const offFrame = sheet.onFrame(dt => {
    velX += (k * (target[0] - cur[0]) - cc * velX) * dt;
    velY += (k * (target[1] - cur[1]) - cc * velY) * dt;
    cur[0] += velX * dt;
    cur[1] += velY * dt;
    let moved = false;
    if (Math.abs(target[0] - cur[0]) < 1e-4 && Math.abs(velX) < 1e-4) { cur[0] = target[0]; velX = 0; } else moved = true;
    if (Math.abs(target[1] - cur[1]) < 1e-4 && Math.abs(velY) < 1e-4) { cur[1] = target[1]; velY = 0; } else moved = true;
    if (moved) { emit(); sync(); }
    return moved;
  });

  return {
    proxy,
    place: sync,
    grab,
    get value() { return cur; },
    get target() { return target; },
    get dragging() { return dragging; },
    hit(wx, wy) { return Math.hypot(wx - cur[0], wy - cur[1]); },
    press(wx, wy) { dragging = true; setTarget([wx, wy]); },
    move(wx, wy) { setTarget([wx, wy]); },
    release() { dragging = false; sheet.invalidate(); },
    set: (v, instant = true) => setTarget(v, instant),
    onChange(fn) { listeners.add(fn); fn(cur); return () => listeners.delete(fn); },
    // the surveyor's mark at the point: double ring, a dot, four ticks; the ticks lengthen while
    // held (path.js's draw, at the value)
    draw(ctx) {
      if (!drawMark) return;
      const [x, y] = cur, held = dragging ? 1 : 0, r = 15;
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = PAL.ink; ctx.fillStyle = PAL.ink; ctx.lineCap = 'round';
      ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
      const t0 = r + 3, t1 = r + 9 + held * 7;
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * t0, Math.sin(a) * t0); ctx.lineTo(Math.cos(a) * t1, Math.sin(a) * t1); ctx.stroke(); }
      ctx.restore();
    },
    dispose() { offFrame(); proxy.removeEventListener('keydown', onKeyDown); },
  };
}