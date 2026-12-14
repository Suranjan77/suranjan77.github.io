// choice.js — a choice between a few things drawn on the canvas, such as weights on a shelf. Its
// value is the chosen option's id; there is no spring, a pick lands where the reader points.
//
// This is path.js's sibling: the keys live on a hidden proxy element (a div[role=radiogroup] the
// registry keeps in the overlay), and the control plugs into the K1 registry.
//
// opts: options (required, at least two { id, label, at: [x, y] }), label (required),
// init (default: the first id), grab = 40 (world units), draw = true (false: the lesson draws its
// own ring).
import { B, offsetBlock, SKETCH } from '../engine/index.js';

export function createChoice(sheet, opts = {}) {
  const { options, label, init = null, grab = 40, draw: drawMark = true } = opts;
  if (!Array.isArray(options) || options.length < 2) throw new TypeError('createChoice needs at least two options');
  const ids = options.map(o => o.id);
  let cur = ids.includes(init) ? init : ids[0], target = cur;
  let dragging = false;
  const listeners = new Set();
  const atOf = id => options.find(o => o.id === id).at;

  const emit = () => { for (const fn of listeners) fn(cur); };

  // The proxy: a hidden radiogroup the registry keeps in the overlay; the reader's keys land here.
  const proxy = document.createElement('div');
  proxy.className = 'plate-control';
  proxy.setAttribute('role', 'radiogroup');
  proxy.setAttribute('tabindex', '0');
  proxy.setAttribute('aria-label', label);
  proxy.style.position = 'absolute';
  proxy.style.width = '44px';
  proxy.style.height = '44px';
  proxy.style.margin = '-22px 0 0 -22px';
  proxy.style.pointerEvents = 'none';
  const radios = options.map(o => {
    const d = document.createElement('div');
    d.setAttribute('role', 'radio');
    d.setAttribute('aria-label', o.label);
    proxy.appendChild(d);
    return d;
  });
  function sync() {
    const { ox, oy, scale } = sheet.layout;
    const [ax, ay] = options[0].at;
    proxy.style.left = `${ox + ax * scale}px`;
    proxy.style.top = `${oy + ay * scale}px`;
    options.forEach((o, i) => radios[i].setAttribute('aria-checked', String(o.id === cur)));
  }
  sync();

  function select(id) {
    if (!ids.includes(id)) throw new TypeError(`createChoice: unknown option "${id}"`);
    cur = id; target = id;
    emit(); sync(); sheet.invalidate();
  }
  const onKeyDown = e => {
    const i = ids.indexOf(cur);
    let j = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = Math.min(ids.length - 1, i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = Math.max(0, i - 1);
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = ids.length - 1;
    else return;
    e.preventDefault();
    if (j !== i) select(ids[j]);
  };
  proxy.addEventListener('keydown', onKeyDown);

  const nearest = (wx, wy) => {
    let best = options[0], bd = Infinity;
    for (const o of options) { const d = Math.hypot(wx - o.at[0], wy - o.at[1]); if (d < bd) { bd = d; best = o; } }
    return [best, bd];
  };

  return {
    proxy,
    place: sync,
    grab,
    get value() { return cur; },
    get target() { return target; },
    get dragging() { return dragging; },
    hit(wx, wy) { return nearest(wx, wy)[1]; },
    press(wx, wy) { dragging = true; const [o, d] = nearest(wx, wy); if (d <= grab) select(o.id); },
    move(wx, wy) { const [o, d] = nearest(wx, wy); if (d <= grab) select(o.id); },
    release() { dragging = false; sheet.invalidate(); },
    set(id) { select(id); },
    onChange(fn) { listeners.add(fn); fn(cur); return () => listeners.delete(fn); },
    // a small ring around the chosen option, cut with the burin
    draw(ctx) {
      if (!drawMark) return;
      const [x, y] = atOf(cur), pts = [];
      for (let i = 0; i < 32; i++) { const a = i * Math.PI * 2 / 32; pts.push([x + Math.cos(a) * 12, y + Math.sin(a) * 12]); }
      offsetBlock(ctx, pts, SKETCH.mustard, { dx: 4, dy: 3, alpha: 0.44, amp: 0.9, seed: 5 });
      const ink = new B.Ink();
      B.outline(ink, pts, { w: 1.8 });
      ink.draw(ctx);
    },
    dispose() { proxy.removeEventListener('keydown', onKeyDown); },
  };
}