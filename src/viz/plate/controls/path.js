// path.js — a handle the reader drags along a curve the lesson chooses, such as a lever's arc or
// a scale's edge. Its value is one number in [0, 1] along the curve, eased by the pull.js spring.
//
// This is today's pull.js path mode turned into a Control: the keys live on a hidden proxy element
// (a div[role=slider] the registry keeps in the overlay) instead of the canvas, and the control
// plugs into the K1 registry. pull.js itself stays unchanged.
//
// opts: path (required, p => [x, y]), label (required), valueText?, init = 0, grab = 70 (world
// units), snaps? (an integer ≥ 2: rest positions i / (snaps − 1)), param? (a URL query name to read
// the start value from; none by default), k = 90, damping = 1 (the spring, as in pull.js),
// play = true (Space/Enter plays to the end in 9 s), draw = true (false: the lesson draws its own
// handle).
import { PAL } from '../engine/plate.js';

const clamp01 = v => Math.max(0, Math.min(1, v));

export function createPathHandle(sheet, opts = {}) {
  const { path, label, valueText = null, init = 0, grab = 70, snaps = null, param = null, k = 90, damping = 1, play = true, draw: drawMark = true } = opts;
  if (typeof path !== 'function') throw new TypeError('createPathHandle needs a path: p => [x, y]');
  const cc = 2 * Math.sqrt(k) * damping;
  const q = new URLSearchParams(location.search);
  const fromUrl = param != null && q.has(param) ? +q.get(param) : NaN;
  let cur = clamp01(Number.isFinite(fromUrl) ? fromUrl : init);
  let target = cur, vel = 0;
  let dragging = false, playing = null;
  const listeners = new Set();
  const rests = Number.isInteger(snaps) && snaps >= 2 ? Array.from({ length: snaps }, (_, i) => i / (snaps - 1)) : null;

  const position = () => path(cur);
  function nearestP(wx, wy) {
    let best = 0, bd = Infinity;
    for (let i = 0; i <= 200; i++) { const t = i / 200, [x, y] = path(t), d = (x - wx) ** 2 + (y - wy) ** 2; if (d < bd) { bd = d; best = t; } }
    // refine
    for (let r = 1 / 200, it = 0; it < 12; it++, r *= 0.5) for (const t of [best - r, best + r]) { if (t < 0 || t > 1) continue; const [x, y] = path(t), d = (x - wx) ** 2 + (y - wy) ** 2; if (d < bd) { bd = d; best = t; } }
    return best;
  }
  const emit = () => { for (const fn of listeners) fn(cur); };

  // The proxy: a hidden slider the registry keeps in the overlay; the reader's keys land here.
  const proxy = document.createElement('div');
  proxy.className = 'plate-control';
  proxy.setAttribute('role', 'slider');
  proxy.setAttribute('tabindex', '0');
  proxy.setAttribute('aria-label', label);
  proxy.setAttribute('aria-valuemin', '0');
  proxy.setAttribute('aria-valuemax', '100');
  proxy.style.position = 'absolute';
  proxy.style.width = '44px';
  proxy.style.height = '44px';
  proxy.style.margin = '-22px 0 0 -22px';
  proxy.style.pointerEvents = 'none';
  function sync() {
    const [x, y] = position(), { ox, oy, scale } = sheet.layout;
    proxy.style.left = `${ox + x * scale}px`;
    proxy.style.top = `${oy + y * scale}px`;
    proxy.setAttribute('aria-valuenow', String(Math.round(cur * 100)));
    if (valueText) proxy.setAttribute('aria-valuetext', valueText(cur));
  }
  sync();

  function setTarget(v, instant = false) {
    target = clamp01(v);
    if (instant || sheet.reduced) { cur = target; vel = 0; }
    emit(); sync(); sheet.invalidate();
  }
  // With snaps, the arrows go to the next rest position strictly above or below the target.
  function nextRest(dir) {
    const order = dir > 0 ? rests : [...rests].reverse();
    for (const r of order) if (dir > 0 ? r > target + 1e-9 : r < target - 1e-9) return r;
    return target;
  }
  const onKeyDown = e => {
    playing = null; // any key stops a play
    const step = e.shiftKey ? 0.15 : 0.04;
    let v = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = rests ? nextRest(1) : target + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = rests ? nextRest(-1) : target - step;
    else if (e.key === 'Home') v = 0;
    else if (e.key === 'End') v = 1;
    else if (e.key === ' ' || e.key === 'Enter') {
      if (!play) return;
      e.preventDefault();
      playing = { from: target < 0.98 ? target : 0, t: 0 };
      return;
    } else return;
    e.preventDefault();
    setTarget(v);
  };
  proxy.addEventListener('keydown', onKeyDown);

  const offFrame = sheet.onFrame(dt => {
    let moved = false;
    if (playing) { // the play advances with the frame dt, not the clock: 9 s to the end
      playing.t += dt;
      const u = playing.t / 9;
      setTarget(playing.from + (1 - playing.from) * Math.min(1, u));
      if (u >= 1) playing = null;
      moved = true;
    }
    const a = k * (target - cur) - cc * vel;
    vel += a * dt;
    cur += vel * dt;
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
    get dragging() { return dragging || !!playing; },
    hit(wx, wy) { const [x, y] = position(); return Math.hypot(wx - x, wy - y); },
    press(wx, wy) { playing = null; dragging = true; setTarget(nearestP(wx, wy)); },
    move(wx, wy) { setTarget(nearestP(wx, wy)); },
    release() { dragging = false; sheet.invalidate(); },
    set: (v, instant = true) => setTarget(v, instant),
    onChange(fn) { listeners.add(fn); fn(cur); return () => listeners.delete(fn); },
    position,
    // the surveyor's mark at the handle: double ring, a dot, four ticks; the ticks lengthen while
    // held (pull.js's draw, without the hop and the lift)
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