// hold.js — a press-and-hold whose value grows while it is held down, such as pouring or heating.
// Its value is one number in [0, 1]; there is no spring — the value follows the hold, frame by
// frame, and target always equals value.
//
// This is path.js's sibling: the keys live on a hidden proxy element (a div[role=slider] the
// registry keeps in the overlay) instead of the canvas, and the control plugs into the K1 registry.
//
// opts: at ([x, y], required), r (the press area's radius, required), label (required), rate (value
// per second while held, required), decay = 0 (value per second lost while not held), valueText?,
// grab = r (world units), draw = true (false: the lesson draws its own ring).
import { B } from '../engine/index.js';

const TWO_PI = Math.PI * 2;

export function createHold(sheet, opts = {}) {
  const { at, r, label, rate, decay = 0, valueText = null, grab = r, draw: drawMark = true } = opts;
  if (!Array.isArray(at) || !Number.isFinite(r)) throw new TypeError('createHold needs an at [x, y] and a radius r');
  let cur = 0;
  let held = false;
  const listeners = new Set();

  const emit = () => { for (const fn of listeners) fn(cur); };

  // The proxy: a hidden slider the registry keeps in the overlay; Space lands here.
  const proxy = document.createElement('div');
  proxy.className = 'plate-control';
  proxy.setAttribute('role', 'slider');
  proxy.setAttribute('tabindex', '0');
  proxy.setAttribute('aria-label', label);
  proxy.setAttribute('aria-valuemin', '0');
  proxy.setAttribute('aria-valuemax', '100');
  proxy.setAttribute('aria-roledescription', 'press and hold');
  proxy.style.position = 'absolute';
  proxy.style.width = '44px';
  proxy.style.height = '44px';
  proxy.style.margin = '-22px 0 0 -22px';
  proxy.style.pointerEvents = 'none';
  function sync() {
    const { ox, oy, scale } = sheet.layout;
    proxy.style.left = `${ox + at[0] * scale}px`;
    proxy.style.top = `${oy + at[1] * scale}px`;
    proxy.setAttribute('aria-valuenow', String(Math.round(cur * 100)));
    if (valueText) proxy.setAttribute('aria-valuetext', valueText(cur));
  }
  sync();

  const setHeld = on => { held = on; sheet.invalidate(); };
  const onKeyDown = e => { if (e.key !== ' ') return; e.preventDefault(); setHeld(true); };
  const onKeyUp = e => { if (e.key !== ' ') return; e.preventDefault(); setHeld(false); };
  proxy.addEventListener('keydown', onKeyDown);
  proxy.addEventListener('keyup', onKeyUp);
  // Focus leaving mid-press must not leave the hold running.
  const onBlur = () => { if (held) setHeld(false); };
  proxy.addEventListener('blur', onBlur);

  // Each frame: while held, the value grows at its rate up to 1; otherwise, with decay, it is lost
  // down to 0. There is no spring; target always equals value.
  const offFrame = sheet.onFrame(dt => {
    const prev = cur;
    if (held) cur = Math.min(1, cur + rate * dt);
    else if (decay > 0) cur = Math.max(0, cur - decay * dt);
    if (cur === prev) return false;
    emit(); sync();
    return true;
  });

  return {
    proxy,
    place: sync,
    grab,
    get value() { return cur; },
    get target() { return cur; },
    get dragging() { return held; },
    hit(wx, wy) { return Math.hypot(wx - at[0], wy - at[1]); },
    // the position does not matter for a hold: the registry only presses when hit is within grab
    press(wx, wy) { setHeld(true); },
    move() {},
    release() { setHeld(false); },
    set(v) { cur = Math.max(0, Math.min(1, v)); emit(); sync(); sheet.invalidate(); },
    onChange(fn) { listeners.add(fn); fn(cur); return () => listeners.delete(fn); },
    // a ring of radius r at at, and an inner arc that fills clockwise with the value, cut with the burin
    draw(ctx) {
      if (!drawMark) return;
      const ink = new B.Ink();
      const ring = [];
      for (let i = 0; i < 48; i++) { const a = i * TWO_PI / 48; ring.push([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r]); }
      B.outline(ink, ring, { w: 1.8 });
      const steps = Math.max(1, Math.ceil(cur * 64));
      if (steps > 0 && cur > 0) {
        const ir = r - 9, arc = [];
        for (let i = 0; i <= steps; i++) { const a = (i / steps) * cur * TWO_PI; arc.push([at[0] + Math.cos(a) * ir, at[1] + Math.sin(a) * ir]); }
        B.outline(ink, arc, { w: 2.6, closed: false, taper: 6 });
      }
      ink.draw(ctx);
    },
    dispose() { offFrame(); proxy.removeEventListener('keydown', onKeyDown); proxy.removeEventListener('keyup', onKeyUp); proxy.removeEventListener('blur', onBlur); },
  };
}
