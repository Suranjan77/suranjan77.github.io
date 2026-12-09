// pull.js — the reader's hand on the plate: a surveyor's mark the reader drags.
//
// Two shapes of pull:
//   path mode:  createPull(sheet, { path: p => [x, y] })            one parameter p in [0, 1] along a world curve
//   free mode:  createPull(sheet, { free: true, bounds: [x0,y0,x1,y1], init: [x, y] })   a point anywhere in bounds
//
// The mark follows the hand through a critically-damped spring (none under reduced motion). onChange fires with
// the SPRUNG value every frame it moves. Keyboard parity: arrows step 0.04 (Shift 0.15), Home / End, Space or
// Enter plays through in 9 s (path mode). After 7 s idle near the start the mark gives one small hop, once.
// Drawing: pull.draw(ctx) cuts the mark in ink at its current place (call it last in your draw()).
//
// opts.valueText(p) -> string: sets aria-valuetext on the slider (screen readers read it instead of the 0-100 number).
// opts.grab (css px, default Infinity): a press farther than this from the mark is not a pull; it goes to
// opts.onFreeDrag(dxCss, dyCss, phase) instead (used to turn a 3D specimen). Phones never get free drags.
import { PAL } from './engine/plate.js';

const clamp01 = v => Math.max(0, Math.min(1, v));

export function createPull(sheet, opts = {}) {
  const { free = false, bounds = [0, 0, 1920, 1080], k = 90, damping = 1.0, label = 'Pull', grab = Infinity, param = 'p', valueText = null } = opts;
  // Both stay mutable: the host creates the pull before the scene's mount()
  // runs, so the scene supplies its own curve / free-drag handler afterwards
  // (setPath / onFreeDrag below).
  let path = opts.path ?? null;
  let onFreeDrag = opts.onFreeDrag ?? null;
  const q = new URLSearchParams(location.search);
  const c = sheet.ink;
  let p = clamp01(q.has(param) ? +q.get(param) : (opts.init ?? 0));
  let target = free ? (opts.init || [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2]).slice() : p;
  let cur = free ? target.slice() : p, vel = free ? [0, 0] : 0;
  let dragging = false, freeDrag = null, pid = -1, playing = null, lastInput = performance.now(), hopped = false, hop = 0;
  const listeners = new Set();
  const reduced = sheet.reduced;
  const cc = 2 * Math.sqrt(k) * damping;

  const pos = () => free ? cur : path(cur);
  function nearestP(wx, wy) {
    let best = 0, bd = Infinity;
    for (let i = 0; i <= 200; i++) { const t = i / 200, [x, y] = path(t), d = (x - wx) ** 2 + (y - wy) ** 2; if (d < bd) { bd = d; best = t; } }
    // refine
    for (let r = 1 / 200, it = 0; it < 12; it++, r *= 0.5) for (const t of [best - r, best + r]) { if (t < 0 || t > 1) continue; const [x, y] = path(t), d = (x - wx) ** 2 + (y - wy) ** 2; if (d < bd) { bd = d; best = t; } }
    return best;
  }
  function setTarget(v, instant = false) {
    if (free) { target = [Math.max(bounds[0], Math.min(bounds[2], v[0])), Math.max(bounds[1], Math.min(bounds[3], v[1]))]; if (instant || reduced) { cur = target.slice(); vel = [0, 0]; } }
    else { target = clamp01(v); if (instant || reduced) { cur = target; vel = 0; } }
    lastInput = performance.now(); emit(); sheet.invalidate();
  }
  const emit = () => { for (const fn of listeners) fn(free ? cur.slice() : cur); };
  const aria = () => { c.setAttribute('role', 'slider'); c.setAttribute('aria-valuemin', '0'); c.setAttribute('aria-valuemax', '100'); c.setAttribute('aria-valuenow', free ? '50' : String(Math.round(cur * 100))); c.setAttribute('aria-label', label); if (valueText && !free) c.setAttribute('aria-valuetext', valueText(cur)); };
  aria();

  const onPointerDown = e => {
    const [wx, wy] = sheet.toWorld(e.clientX, e.clientY), [mx, my] = sheet.toScreen(...pos());
    const far = Math.hypot(e.clientX - mx, e.clientY - my) > grab;
    try { c.setPointerCapture(e.pointerId); } catch {}
    pid = e.pointerId; playing = null; c.focus({ preventScroll: true });
    if (far && onFreeDrag && !sheet.mobile()) { freeDrag = [e.clientX, e.clientY]; onFreeDrag(0, 0, 'start'); return; }
    dragging = true; setTarget(free ? [wx, wy] : nearestP(wx, wy));
  };
  const onPointerMove = e => {
    if (e.pointerId !== pid) return;
    if (freeDrag) { onFreeDrag(e.clientX - freeDrag[0], e.clientY - freeDrag[1], 'move'); freeDrag = [e.clientX, e.clientY]; sheet.invalidate(); return; }
    if (!dragging) return;
    const [wx, wy] = sheet.toWorld(e.clientX, e.clientY); setTarget(free ? [wx, wy] : nearestP(wx, wy));
  };
  const onPointerUp = e => { if (e.pointerId !== pid) return; if (freeDrag) onFreeDrag(0, 0, 'end'); dragging = false; freeDrag = null; pid = -1; sheet.invalidate(); };
  const onKeyDown = e => {
    const step = e.shiftKey ? 0.15 : 0.04;
    if (free) {
      const s = step * (bounds[2] - bounds[0]), d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
      if (d) { e.preventDefault(); setTarget([target[0] + d[0], target[1] + d[1]]); }
      return;
    }
    let v = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = target + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = target - step;
    else if (e.key === 'Home') v = 0; else if (e.key === 'End') v = 1;
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); playing = { t0: performance.now(), from: target < 0.98 ? target : 0 }; return; }
    if (v !== null) { e.preventDefault(); playing = null; setTarget(v); }
  };
  c.addEventListener('pointerdown', onPointerDown);
  c.addEventListener('pointermove', onPointerMove);
  c.addEventListener('pointerup', onPointerUp); c.addEventListener('pointercancel', onPointerUp);
  c.addEventListener('keydown', onKeyDown);

  const offFrame = sheet.onFrame(dt => {
    let moved = false;
    if (playing) { const u = (performance.now() - playing.t0) / 9000; setTarget(playing.from + (1 - playing.from) * Math.min(1, u)); if (u >= 1) playing = null; moved = true; }
    if (!hopped && !free && !reduced && !dragging && performance.now() - lastInput > 7000 && cur < 0.08) { hopped = true; hop = 1; }
    if (hop > 0) { hop = Math.max(0, hop - dt * 1.6); moved = true; }
    if (free) {
      for (const i of [0, 1]) { const a = k * (target[i] - cur[i]) - cc * vel[i]; vel[i] += a * dt; cur[i] += vel[i] * dt; }
      if (Math.hypot(target[0] - cur[0], target[1] - cur[1]) < 0.05 && Math.hypot(...vel) < 0.05) { cur = target.slice(); vel = [0, 0]; } else moved = true;
    } else {
      const a = k * (target - cur) - cc * vel; vel += a * dt; cur += vel * dt;
      if (Math.abs(target - cur) < 1e-4 && Math.abs(vel) < 1e-4) { cur = target; vel = 0; } else moved = true;
    }
    if (moved) { emit(); aria(); }
    return moved;
  });

  const api = {
    get value() { return free ? cur.slice() : cur; },
    get target() { return free ? target.slice() : target; },
    get dragging() { return dragging || !!playing; },
    get hop() { return hop; },
    set: (v, instant = true) => setTarget(v, instant),
    onChange(fn) { listeners.add(fn); fn(free ? cur.slice() : cur); return () => listeners.delete(fn); },
    position: pos,
    // Re-target the curve (the host builds the pull before the scene knows
    // anything), and hand over a free-drag handler after mount().
    setPath(fn) { if (typeof fn !== 'function') throw new TypeError('pull.setPath expects a function p => [x, y]'); path = fn; sheet.invalidate(); },
    set onFreeDrag(fn) { if (fn != null && typeof fn !== 'function') throw new TypeError('pull.onFreeDrag expects a function (dx, dy, phase) or null'); onFreeDrag = fn; },
    // End the pull: the spring leaves the sheet's frame loop and the canvas
    // listeners go with it — an unmounted (or re-cut) pull must not keep the
    // spring running against a detached sheet.
    dispose() {
      offFrame();
      c.removeEventListener('pointerdown', onPointerDown);
      c.removeEventListener('pointermove', onPointerMove);
      c.removeEventListener('pointerup', onPointerUp);
      c.removeEventListener('pointercancel', onPointerUp);
      c.removeEventListener('keydown', onKeyDown);
    },
    // the surveyor's mark: double ring, a dot, four ticks; the ticks lengthen while held
    draw(ctx, { r = 15, at = null } = {}) {
      const [x, y] = at || pos(), lift = Math.sin(hop * Math.PI) * 10, held = dragging ? 1 : 0;
      ctx.save(); ctx.translate(x, y - lift); ctx.strokeStyle = PAL.ink; ctx.fillStyle = PAL.ink; ctx.lineCap = 'round';
      ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
      const t0 = r + 3, t1 = r + 9 + held * 7;
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * t0, Math.sin(a) * t0); ctx.lineTo(Math.cos(a) * t1, Math.sin(a) * t1); ctx.stroke(); }
      ctx.restore();
    },
  };
  return api;
}
