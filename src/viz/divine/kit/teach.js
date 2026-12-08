// The teaching layer over a Divine scene (docs/teaching.md): named controls, the spark's rail,
// short labels with leader lines, and one gauge per lesson. Plain DOM in host.overlay, styled by
// the .teach-* rules in site.css; site only (the sketches have no lesson HUD to hang it on).

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

/** Keeps the overlay's corner panels in one place, so controls and gauges never overlap. */
function corner(host, where) {
  const key = 'teach-corner-' + where;
  let box = host.overlay.querySelector('.' + key);
  if (!box) { box = el('div', 'teach-corner ' + key); host.overlay.appendChild(box); }
  return box;
}

/** World (the scene's unit square, scale = min(w, h) * 0.44) to CSS px in the stage. */
export function toCss(canvas, wx, wy) {
  const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1, s = Math.min(cw, ch) * 0.44;
  return [cw / 2 + wx * s, ch / 2 - wy * s];
}

/**
 * Named controls in the stage's top-left corner.
 * items: { type: 'slider', id, label, min, max, step, value, format(v), stops: [{ v, label }], keys, onInput(v) }
 *      | { type: 'switch', id, label, options: [{ value, label }], value, key, onChange(v) }
 * Returns { set(id, v) } to reflect changes made by keys, beats or Show me.
 */
export function createControls(host, items) {
  const box = el('div', 'teach-panel teach-controls');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Controls');
  corner(host, 'tl').appendChild(box);
  const setters = {};
  for (const it of items) {
    const row = el('div', 'teach-control');
    const head = el('div', 'teach-control-head');
    const name = el('span', 'teach-control-name', it.label);
    head.appendChild(name);
    if (it.type === 'slider') {
      const val = el('span', 'teach-control-value');
      head.appendChild(val);
      if (it.keys) head.appendChild(el('kbd', 'teach-key', it.keys));
      const input = el('input', 'teach-range');
      Object.assign(input, { type: 'range', min: String(it.min), max: String(it.max), step: String(it.step ?? 'any'), value: String(it.value) });
      input.setAttribute('aria-label', it.label);
      const stops = el('div', 'teach-stops');
      for (const s of it.stops || []) {
        const b = el('button', 'teach-stop', s.label);
        b.type = 'button';
        b.style.left = `${((s.v - it.min) / (it.max - it.min)) * 100}%`;
        b.setAttribute('aria-label', `${it.label}: ${s.label}`);
        host.scope.on(b, 'click', () => { set(s.v); it.onInput?.(s.v); });
        stops.appendChild(b);
      }
      const set = v => {
        input.value = String(v);
        const t = it.format ? it.format(+v) : String(v);
        val.textContent = t;
        input.setAttribute('aria-valuetext', t);
        input.style.setProperty('--fill', `${((+v - it.min) / (it.max - it.min)) * 100}%`);
      };
      host.scope.on(input, 'input', () => { set(+input.value); it.onInput?.(+input.value); });
      set(it.value);
      setters[it.id] = set;
      row.append(head, input, stops);
    } else {
      if (it.key) head.appendChild(el('kbd', 'teach-key', it.key));
      const group = el('div', 'teach-switch');
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', it.label);
      const buttons = it.options.map(o => {
        const b = el('button', 'teach-switch-option', o.label);
        b.type = 'button';
        b.setAttribute('role', 'radio');
        host.scope.on(b, 'click', () => { set(o.value); it.onChange?.(o.value); });
        group.appendChild(b);
        return [o.value, b];
      });
      const set = v => { for (const [ov, b] of buttons) b.setAttribute('aria-checked', String(ov === v)); };
      set(it.value);
      setters[it.id] = set;
      row.append(head, group);
    }
    box.appendChild(row);
  }
  return { el: box, set: (id, v) => setters[id]?.(v) };
}

/**
 * The spark's rail: a drawn track with both ends named and the value beside the spark.
 * x, y0 (the spark at p = 0), y1 (p = 1) are fractions of the stage, as passed to createSpark.
 */
export function createRail(host, { x, y0, y1, low, high, name }) {
  const rail = el('div', 'teach-rail');
  rail.setAttribute('aria-hidden', 'true');
  const track = el('div', 'teach-rail-track');
  const hi = el('div', 'teach-rail-end teach-rail-high', high);
  const lo = el('div', 'teach-rail-end teach-rail-low', low);
  const tag = el('div', 'teach-rail-tag');
  const title = name ? el('div', 'teach-rail-name', name) : null;
  rail.append(track, hi, lo, tag);
  if (title) rail.appendChild(title);
  host.overlay.appendChild(rail);
  const top = Math.min(y0, y1), bottom = Math.max(y0, y1);
  Object.assign(rail.style, { left: `${x * 100}%`, top: `${top * 100}%`, height: `${(bottom - top) * 100}%` });
  let last = '';
  return {
    el: rail,
    update(p, text) {
      const y = y0 < y1 ? p : 1 - p; // fraction from the top of the rail
      const key = Math.round(y * 400) + text;
      if (key === last) return;
      last = key;
      tag.style.top = `${y * 100}%`;
      tag.textContent = text;
    },
  };
}

/**
 * Short labels with a leader line, anchored at a point in the stage (CSS px).
 * place(key, text, x, y, { side: 'right' | 'left' | 'up' | 'down', tone }) shows or moves one;
 * hide(key) fades it; only what is placed each frame needs updating.
 */
export function createLabels(host) {
  const layer = el('div', 'teach-labels');
  layer.setAttribute('aria-hidden', 'true');
  host.overlay.appendChild(layer);
  const map = new Map();
  function place(key, text, x, y, opts = {}) {
    let l = map.get(key);
    if (!l) {
      const root = el('div', 'teach-label');
      const dot = el('i', 'teach-label-dot');
      const line = el('i', 'teach-label-line');
      const span = el('span', 'teach-label-text');
      root.append(dot, line, span);
      layer.appendChild(root);
      l = { root, span, text: '', side: '', tone: '', on: false };
      map.set(key, l);
    }
    if (l.text !== text) { l.text = text; l.span.textContent = text; }
    const side = opts.side || 'right', tone = opts.tone || '';
    if (l.side !== side) { l.root.dataset.side = side; l.side = side; }
    if (l.tone !== tone) { l.root.dataset.tone = tone; l.tone = tone; }
    l.root.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    if (!l.on) { l.on = true; l.root.classList.add('on'); }
  }
  function hide(key) {
    const l = map.get(key);
    if (l && l.on) { l.on = false; l.root.classList.remove('on'); }
  }
  /** Hide every label not in keep. */
  function only(keep) { for (const k of map.keys()) if (!keep.includes(k)) hide(k); }
  return { place, hide, only };
}

/**
 * One gauge in the stage's top-right corner: a title, an SVG drawing area (viewBox 0 0 w h) and
 * a line of text. draw(svgMarkup, caption) only touches the DOM when something changed.
 */
export function createGauge(host, { title, w = 160, h = 96 }) {
  const box = el('div', 'teach-panel teach-gauge');
  box.setAttribute('aria-hidden', 'true');
  const head = el('div', 'teach-gauge-title', title);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('class', 'teach-gauge-svg');
  const cap = el('div', 'teach-gauge-caption');
  box.append(head, svg, cap);
  corner(host, 'tr').appendChild(box);
  let lastSvg = '', lastCap = '';
  return {
    el: box, w, h,
    draw(markup, caption = '') {
      if (markup !== lastSvg) { lastSvg = markup; svg.innerHTML = markup; }
      if (caption !== lastCap) { lastCap = caption; cap.textContent = caption; }
    },
  };
}

/** A quick, cheap number format for gauges and tags. */
export const fmt = (v, d = 2) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d);
