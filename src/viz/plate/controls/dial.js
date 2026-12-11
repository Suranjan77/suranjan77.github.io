// dial.js — a dial the reader turns around a centre, such as a prevalence wheel or a valve. Its
// value is one number in [min, max] mapped onto the arc, eased by the spring from pull.js.
//
// This is path.js's sibling: the keys live on a hidden proxy element (a div[role=slider] the
// registry keeps in the overlay) instead of the canvas, and the control plugs into the K1 registry.
//
// opts: centre ([x, y], required), radius (required), min, max (required), from, to (radians in
// canvas angles, where y points down so angles grow clockwise; to > from and to − from ≤ 2π),
// label (required), valueText?, init = min, step = (max − min) / 25, grab = 70 (world units),
// k = 90, damping = 1 (the spring, as in path.js), draw = true (false: the lesson draws its own
// handle).
import { PAL } from '../engine/plate.js';

const TWO_PI = Math.PI * 2;

export function createDial(sheet, opts = {}) {
  const { centre, radius, min, max, from, to, label, valueText = null, init = min, step = (max - min) / 25, grab = 70, k = 90, damping = 1, draw: drawMark = true } = opts;
  if (!Array.isArray(centre) || !Number.isFinite(radius) || !(to > from) || to - from > TWO_PI) throw new TypeError('createDial needs a centre, a radius, min, max and an arc with to > from, to − from ≤ 2π');
  const cc = 2 * Math.sqrt(k) * damping;
  const clamp = v => Math.max(min, Math.min(max, v));
  let cur = clamp(Number.isFinite(init) ? init : min);
  let target = cur, vel = 0;
  let dragging = false;
  const listeners = new Set();

  // The value maps linearly onto the arc, and the handle sits at centre + radius·(cos a, sin a).
  const position = () => {
    const a = from + ((cur - min) / (max - min)) * (to - from);
    return [centre[0] + radius * Math.cos(a), centre[1] + radius * Math.sin(a)];
  };
  // The pointer's place on the arc: a = atan2(y − cy, x − cx), u = ((a − from) mod 2π) / (to − from).
  // Off the arc (u > 1), snap to whichever end is nearer in angle.
  function uFrom(wx, wy) {
    const a = Math.atan2(wy - centre[1], wx - centre[0]);
    let u = ((((a - from) % TWO_PI) + TWO_PI) % TWO_PI) / (to - from);
    if (u > 1) {
      const endDist = (u - 1) * (to - from), startDist = TWO_PI - u * (to - from);
      u = endDist <= startDist ? 1 : 0;
    }
    return u;
  }
  const emit = () => { for (const fn of listeners) fn(cur); };

  // The proxy: a hidden slider the registry keeps in the overlay; the reader's keys land here.
  const proxy = document.createElement('div');
  proxy.className = 'plate-control';
  proxy.setAttribute('role', 'slider');
  proxy.setAttribute('tabindex', '0');
  proxy.setAttribute('aria-label', label);
  proxy.setAttribute('aria-valuemin', String(min));
  proxy.setAttribute('aria-valuemax', String(max));
  proxy.style.position = 'absolute';
  proxy.style.width = '44px';
  proxy.style.height = '44px';
  proxy.style.margin = '-22px 0 0 -22px';
  proxy.style.pointerEvents = 'none';
  function sync() {
    const [x, y] = position(), { ox, oy, scale } = sheet.layout;
    proxy.style.left = `${ox + x * scale}px`;
    proxy.style.top = `${oy + y * scale}px`;
    proxy.setAttribute('aria-valuenow', String(Math.round(cur * 100) / 100));
    if (valueText) proxy.setAttribute('aria-valuetext', valueText(cur));
  }
  sync();

  function setTarget(v, instant = false) {
    target = clamp(v);
    if (instant || sheet.reduced) { cur = target; vel = 0; }
    emit(); sync(); sheet.invalidate();
  }
  const onKeyDown = e => {
    const amt = e.shiftKey ? step * 4 : step;
    let v = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = target + amt;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = target - amt;
    else if (e.key === 'Home') v = min;
    else if (e.key === 'End') v = max;
    else return;
    e.preventDefault();
    setTarget(v);
  };
  proxy.addEventListener('keydown', onKeyDown);

  const offFrame = sheet.onFrame(dt => {
    const a = k * (target - cur) - cc * vel;
    vel += a * dt;
    cur += vel * dt;
    let moved = false;
    if (Math.abs(target - cur) < 1e-4 && Math.abs(vel) < 1e-4) { cur = target; vel = 0; } else moved = true;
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
    hit(wx, wy) { const [x, y] = position(); return Math.hypot(wx - x, wy - y); },
    press(wx, wy) { dragging = true; setTarget(min + uFrom(wx, wy) * (max - min)); },
    move(wx, wy) { setTarget(min + uFrom(wx, wy) * (max - min)); },
    release() { dragging = false; sheet.invalidate(); },
    set: (v, instant = true) => setTarget(v, instant),
    onChange(fn) { listeners.add(fn); fn(cur); return () => listeners.delete(fn); },
    position,
    // the surveyor's mark at the handle: double ring, a dot, four ticks; the ticks lengthen while
    // held (path.js's draw, unchanged)
    draw(ctx) {
      if (!drawMark) return;
      const [x, y] = position(), held = dragging ? 1 : 0, r = 15;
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
