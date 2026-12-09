// sheet.js — the page shell every plate runs in.
//
// Three stacked layers fill the viewport:
//   #paper  2D canvas: laid paper, plate tone, the pressed plate mark (redrawn only on resize)
//   #gl     optional WebGL canvas for 3D specimens (burin3d.js), multiplied onto the paper
//   #ink    2D canvas: washes and ink in world units, multiplied onto everything below; takes the pointer
//
// A plate is authored in a fixed WORLD (1920×1080 landscape, 1080×1920 portrait on narrow screens) and fitted
// into the viewport ("contain"); the paper runs on past the plate mark to the screen edges.
//
//   const sheet = await createSheet({ build(layout) {…}, draw(ctx, t, layout) { …; return busy }, codex: '…' });
//
// build(layout) runs at start and whenever the orientation flips (rebuild your inks for layout.W × layout.H).
// draw(ctx, t, layout) gets a context already in world units; t is the CUTTING CLOCK in seconds (restart() resets it;
// it is 1e4, everything finished, under reduced motion and ?still). Return true while anything is still being cut or
// moving; the loop then keeps drawing, otherwise it sleeps until sheet.invalidate().
// stop() ends the sheet: cancels the frame loop and takes back the window listeners — call it on unmount, so an
// SPA-navigated-away plate page leaves no orphaned 60fps cycle against a detached canvas.
import { drawSheet, PAL } from './engine/plate.js';

export { PAL };
// Debug globals (window.sketch, the frame log) exist outside production builds, or with ?debug.
// Inside a bundler process.env.NODE_ENV is inlined; a bare sketch page has no process, so it stays debug.
const PROD = (() => { try { return process.env.NODE_ENV === 'production'; } catch { return false; } })();
export const isDebug = () => !PROD || new URLSearchParams(location.search).has('debug');
export const PIGMENT = {
  probability: '#c8912e', 'linear-algebra': '#b4505a', calculus: '#6f8a3a', 'classical-ml': '#c4512f',
  'deep-learning': '#3f4f7a', diffusion: '#4f8f80', llms: '#3f5fa8', optimisation: '#a35a2e',
  blueGrey: '#a9bcc0', buff: '#d8c08a',
};
export const ROMAN = n => { const r = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, k] of r) while (n >= v) { s += k; n -= v; } return s; };

const CSS = `html,body{margin:0;height:100%;overflow:hidden;background:${PAL.paper};color:${PAL.ink}}
#paper,#gl,#ink{position:fixed;inset:0;width:100%;height:100%;display:block}
#gl,#ink{mix-blend-mode:multiply}
#ink{touch-action:none;outline:none;cursor:crosshair}
#ink:focus-visible{outline:1px solid ${PAL.ink};outline-offset:-6px}
#back{position:fixed;top:14px;left:18px;z-index:5;font:600 11px/1 "Bodoni Moda",serif;letter-spacing:.16em;color:${PAL.ink};text-decoration:none;opacity:.7}
#back:hover,#back:focus-visible{opacity:1;text-decoration:underline;text-underline-offset:3px;outline:none}
#cap{position:fixed;left:8vw;right:8vw;bottom:max(3.2vh,12px);z-index:4;text-align:center;pointer-events:none;font:italic 400 clamp(15px,1.55vw,21px)/1.4 "EB Garamond",Georgia,serif;color:${PAL.ink};clip-path:inset(0 0 0 0)}
#cap.cut{animation:write .9s cubic-bezier(.3,.1,.3,1) both}
@keyframes write{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
#nogl{position:fixed;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;font:italic 18px/1.5 "EB Garamond",Georgia,serif;z-index:6;background:${PAL.paper}}
#nogl[hidden]{display:none}
#codex{position:fixed;right:max(4vw,16px);bottom:max(9vh,56px);z-index:7;max-width:min(30rem,86vw);padding:1.1rem 1.4rem 1.2rem;background:${PAL.paper};border:2px solid ${PAL.ink};outline:.5px solid ${PAL.ink};outline-offset:-7px;font:400 16px/1.5 "EB Garamond",Georgia,serif;color:${PAL.ink}}
#codex:not([open]){display:none}
#codex summary{list-style:none;font:600 12px/1 "Bodoni Moda",serif;letter-spacing:.16em;margin-bottom:.6rem;cursor:pointer}
#codex summary::-webkit-details-marker{display:none}
#codex em{font-style:italic}
@media (prefers-reduced-motion:reduce){#cap.cut{animation:none}}`;

// Container mode: the same layers, scoped to a host element. No html/body rule: the page keeps its own scroll.
const HOST_CSS = `.sheet-host{position:relative;overflow:hidden;isolation:isolate;background:${PAL.paper};color:${PAL.ink}}
.sheet-host [data-layer=paper],.sheet-host [data-layer=gl],.sheet-host [data-layer=ink]{position:absolute;inset:0;width:100%;height:100%;display:block}
.sheet-host [data-layer=gl],.sheet-host [data-layer=ink]{mix-blend-mode:multiply}
.sheet-host [data-layer=ink]{touch-action:none;outline:none;cursor:crosshair}
.sheet-host [data-layer=ink]:focus-visible{outline:1px solid ${PAL.ink};outline-offset:-6px}
.sheet-host [data-layer=cap]{position:absolute;left:8%;right:8%;bottom:max(3.2%,12px);z-index:4;text-align:center;pointer-events:none;font:italic 400 clamp(15px,1.55vw,21px)/1.4 "EB Garamond",Georgia,serif;color:${PAL.ink};clip-path:inset(0 0 0 0)}
.sheet-host [data-layer=cap].cut{animation:write .9s cubic-bezier(.3,.1,.3,1) both}
@keyframes write{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.sheet-host [data-layer=nogl]{position:absolute;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;font:italic 18px/1.5 "EB Garamond",Georgia,serif;z-index:6;background:${PAL.paper}}
.sheet-host [data-layer=nogl][hidden]{display:none}
@media (prefers-reduced-motion:reduce){.sheet-host [data-layer=cap].cut{animation:none}}`;
let hostCssUsers = 0;
function acquireHostCss() {
  hostCssUsers++;
  if (!document.getElementById('sheet-css-host')) { const st = document.createElement('style'); st.id = 'sheet-css-host'; st.textContent = HOST_CSS; document.head.appendChild(st); }
}
function releaseHostCss() {
  hostCssUsers = Math.max(0, hostCssUsers - 1);
  if (hostCssUsers === 0) document.getElementById('sheet-css-host')?.remove();
}

export async function createSheet(opts = {}) {
  const { host = null, landscape = [1920, 1080], portrait = [1080, 1920], inset = 44, alignY = 0.5, mark = true, bottom = 0, gl = false, back = '../index.html', codex = '', label = 'Engraved plate' } = opts;
  const q = new URLSearchParams(location.search);
  const fast = q.has('fast'), still = q.has('still');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;

  if (host) { host.classList.add('sheet-host'); acquireHostCss(); }
  else if (!document.getElementById('sheet-css')) { const st = document.createElement('style'); st.id = 'sheet-css'; st.textContent = CSS; document.head.prepend(st); }
  if (!document.querySelector('link[rel*="icon"]')) { const lk = document.createElement('link'); lk.rel = 'icon'; lk.href = 'data:,'; document.head.appendChild(lk); }
  const mk = (id, tag, fn) => {
    let el = host ? host.querySelector(`[data-layer="${id}"]`) : document.getElementById(id);
    if (!el) { el = document.createElement(tag); if (host) el.dataset.layer = id; else el.id = id; fn?.(el); (host || document.body).appendChild(el); }
    return el;
  };
  const layerOf = id => host ? host.querySelector(`[data-layer="${id}"]`) : document.getElementById(id);
  const paper = mk('paper', 'canvas', c => c.setAttribute('aria-hidden', 'true'));
  const glc = gl ? mk('gl', 'canvas', c => c.setAttribute('aria-hidden', 'true')) : null;
  const ink = mk('ink', 'canvas', c => { c.tabIndex = 0; c.setAttribute('aria-label', label); });
  if (back && !host) mk('back', 'a', a => { a.href = back; a.textContent = '← LIST OF PLATES'; });
  const cap = mk('cap', 'div', c => c.setAttribute('aria-live', 'polite'));
  const nogl = mk('nogl', 'div', n => { n.hidden = true; n.textContent = 'This plate needs WebGL 2. The explanation of the plate (press ?) still describes it.'; });
  if (codex) mk('codex', 'details', d => { d.innerHTML = `<summary>EXPLANATION OF THE PLATE</summary><div>${codex}</div>`; });
  const onKey = e => {
    const cx = layerOf('codex'); if (!cx) return;
    if (e.key === '?') { e.preventDefault(); cx.open = !cx.open; }
    else if (e.key === 'Escape' && cx.open) cx.open = false;
  };
  addEventListener('keydown', onKey);

  await Promise.all(['600 40px "Bodoni Moda"', 'italic 400 40px "Bodoni Moda"', '400 40px "Pinyon Script"', 'italic 400 20px "EB Garamond"'].map(f => document.fonts.load(f).catch(() => {})));

  const pctx = paper.getContext('2d'), ctx = ink.getContext('2d');
  const layout = { W: 0, H: 0, portrait: false, plate: null, scale: 1, ox: 0, oy: 0, dpr: 1, cssW: 0, cssH: 0, mobile: false };
  let clock0 = performance.now(), dirty = true, busy = false, built = false, readyFlag = false, stopped = false, handle = 0;
  const frameFns = new Set();

  function fit() {
    const hr = host ? host.getBoundingClientRect() : null;
    const cssW = hr ? Math.max(1, hr.width) : innerWidth, cssH = hr ? Math.max(1, hr.height) : innerHeight, mobile = coarse || Math.min(cssW, cssH) < 520;
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
    const por = !!portrait && cssW / cssH < 0.8;
    const [W, H] = por ? portrait : landscape;
    // bottom: CSS px kept clear under the plate (a caption band); the plate fits the rest
    const availH = Math.max(1, cssH - bottom);
    const scale = Math.min(cssW / W, availH / H), ox = (cssW - W * scale) / 2, oy = (availH - H * scale) * alignY;
    const flipped = por !== layout.portrait || W !== layout.W;
    Object.assign(layout, { W, H, portrait: por, plate: [inset * 1.6, inset, W - inset * 1.6, H - inset], scale, ox, oy, dpr, cssW, cssH, mobile });
    if (por) layout.plate = [inset, inset * 1.6, W - inset, H - inset * 1.6];
    for (const c of [paper, ink]) { c.width = Math.round(cssW * dpr); c.height = Math.round(cssH * dpr); }
    pctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    drawSheet(pctx, { W, H, plate: layout.plate, mark });
    return flipped;
  }
  function worldTransform(c) { c.setTransform(layout.dpr * layout.scale, 0, 0, layout.dpr * layout.scale, layout.dpr * layout.ox, layout.dpr * layout.oy); }

  const origin = () => host ? ink.getBoundingClientRect() : { left: 0, top: 0 };
  const sheet = {
    paper, ink, glCanvas: glc, ctx, layout, reduced, fast, still, mobile: () => layout.mobile,
    cutTime: () => (reduced || still) ? 1e4 : (performance.now() - clock0) / 1000,
    restart() { clock0 = performance.now(); dirty = true; },
    invalidate() { dirty = true; },
    // client (viewport) coordinates <-> world; in container mode the canvas origin is the host's, not the window's
    toWorld: (clientX, clientY) => { const r = origin(); return [(clientX - r.left - layout.ox) / layout.scale, (clientY - r.top - layout.oy) / layout.scale]; },
    toScreen: (x, y) => { const r = origin(); return [r.left + layout.ox + x * layout.scale, r.top + layout.oy + y * layout.scale]; },
    caption(text) {
      if (cap.textContent === text) return;
      cap.textContent = text; cap.classList.remove('cut'); void cap.offsetWidth; cap.classList.add('cut');
    },
    onFrame(fn) { frameFns.add(fn); return () => frameFns.delete(fn); },
    noGL() { nogl.hidden = false; },
    ready() { readyFlag = true; if (window.sketch) window.sketch.ready = true; },
    get isReady() { return readyFlag; },
    // the test hook: scenes give set(p) / get() for their main pull
    hook({ set, get }) {
      const h = { ready: readyFlag, set, get p() { return get(); } };
      if (isDebug()) window.sketch = h;
      return h;
    },
    // End the sheet: cancel the pending frame, stop the loop and take back the
    // window listeners. Without it an unmounted plate page (SPA navigation)
    // keeps a 60fps cycle running against a detached canvas.
    stop() {
      stopped = true;
      if (fast) clearTimeout(handle); else cancelAnimationFrame(handle);
      clearTimeout(resizeT);
      removeEventListener('keydown', onKey);
      removeEventListener('resize', onResize);
      ro?.disconnect();
      if (host) releaseHostCss();
    },
  };

  async function rebuild() { await opts.build?.(layout, sheet); built = true; dirty = true; }
  fit(); await rebuild();
  let resizeT = 0;
  const onResize = () => { clearTimeout(resizeT); resizeT = setTimeout(async () => { const flipped = fit(); if (flipped) await rebuild(); opts.resize?.(layout, sheet); dirty = true; }, 60); };
  let ro = null;
  if (host && typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(onResize); ro.observe(host); }
  else addEventListener('resize', onResize);

  let last = performance.now();
  function frame() {
    if (stopped) return; // a callback queued before stop() fires late: reschedule nothing
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    let moving = false;
    for (const fn of frameFns) moving = fn(dt) || moving;
    if (built && (dirty || busy || moving)) {
      dirty = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ink.width, ink.height);
      worldTransform(ctx);
      busy = !!opts.draw?.(ctx, sheet.cutTime(), layout, dt);
    }
    schedule();
  }
  const schedule = () => { handle = fast ? setTimeout(frame, 16) : requestAnimationFrame(frame); };
  schedule();
  return sheet;
}
