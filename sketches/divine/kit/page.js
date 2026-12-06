// Shared CSS, DOM chrome (#back, #cap, #nogl, #codex '?' toggle), ?p/?q/?fast/?still wiring, and window.sketch.
import { clamp01 } from './gl.js';

const CSS = `html,body{margin:0;height:100%;background:#04050d;overflow:hidden;color:#efe8f6}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none}
canvas:active{cursor:grabbing}
#cap{position:fixed;left:6vw;right:6vw;bottom:max(7vh,28px);text-align:center;pointer-events:none;font:italic 300 clamp(15px,2vw,22px)/1.55 'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif;letter-spacing:.045em;opacity:0;transition:opacity 1.4s ease;text-shadow:0 0 22px #000,0 0 6px #000}
#cap.on{opacity:.88}
#back{position:fixed;top:14px;left:16px;font:500 11px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:#9a93b8;text-decoration:none;opacity:.55;z-index:10}
#back:hover,#back:focus-visible{opacity:1;outline:none;color:#fff}
#nogl{position:fixed;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;font:16px/1.5 Georgia,serif;z-index:30}
#nogl[hidden]{display:none}
#codex{display:none;position:fixed;left:50%;bottom:max(15vh,64px);transform:translateX(-50%);max-width:min(36rem,88vw);padding:1rem 1.35rem;background:rgba(6,8,20,.90);border:1px solid rgba(175,165,215,.22);border-radius:6px;backdrop-filter:blur(10px);color:#efe8f6;font:400 clamp(13px,1.4vw,15px)/1.6 'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;letter-spacing:.02em;box-shadow:0 12px 40px rgba(0,0,0,.7);z-index:20}
#codex[open]{display:block}
#codex summary{font:500 10px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:#9a93b8;cursor:pointer;list-style:none;margin-bottom:.5rem}
#codex summary::-webkit-details-marker{display:none}`;

let cssDone = false, keysDone = false;

export function injectCSS() {
  if (cssDone || typeof document === 'undefined') return;
  cssDone = true;
  const st = document.createElement('style'); st.id = 'kit-css'; st.textContent = CSS; document.head.prepend(st);
  if (!document.querySelector('link[rel*="icon"]')) { const lk = document.createElement('link'); lk.rel = 'icon'; lk.href = 'data:,'; document.head.appendChild(lk); }
}
injectCSS();

export function runPage(opts = {}) {
  injectCSS();
  const mk = (id, tag, fn) => { let el = document.getElementById(id); if (!el) { el = document.createElement(tag); el.id = id; fn(el); document.body.appendChild(el); } };
  if (opts.back !== false) mk('back', 'a', a => { a.href = typeof opts.back === 'string' ? opts.back : '../index.html'; a.innerHTML = '&larr; sketches'; });
  mk('cap', 'div', c => c.setAttribute('aria-live', 'polite'));
  mk('nogl', 'div', n => { n.hidden = true; n.textContent = 'This piece needs WebGL 2 with float render targets.'; });
  if (opts.codex) mk('codex', 'details', d => { d.hidden = true; d.innerHTML = `<summary>Codex</summary><div>${opts.codex}</div>`; });

  if (!keysDone) {
    keysDone = true;
    addEventListener('keydown', e => {
      const cx = document.getElementById('codex'); if (!cx) return;
      if (e.key === '?') { e.preventDefault(); const on = !cx.open; cx.hidden = !on; cx.open = on; }
      else if (e.key === 'Escape' && cx.open) { cx.open = false; cx.hidden = true; }
    });
  }

  let rFlag = true;
  if (opts.ready?.then) { rFlag = false; opts.ready.then(() => { rFlag = true; }); }
  const isReady = () => typeof opts.ready === 'function' ? Boolean(opts.ready())
    : opts.ready?.then ? rFlag : opts.ready !== undefined ? Boolean(opts.ready) : opts.atlas ? Boolean(opts.atlas.done) : true;

  let fbP = 0, fbQ = 0;
  const setP = v => { const c = clamp01(+v || 0); fbP = c; opts.spark?.set(c); opts.set?.(c); };
  const getP = () => typeof opts.p === 'function' ? opts.p() : opts.getP ? opts.getP() : opts.spark ? opts.spark.p : fbP;
  const has2 = Boolean(opts.spark2 || opts.set2);
  const setQ = v => { const c = clamp01(+v || 0); fbQ = c; opts.spark2?.set(c); opts.set2?.(c); };
  const getQ = () => typeof opts.q === 'function' ? opts.q() : opts.spark2 ? opts.spark2.p : fbQ;

  const sketch = { get ready() { return isReady(); }, get p() { return getP(); }, set: setP };
  if (has2) { sketch.set2 = setQ; Object.defineProperty(sketch, 'q', { get: getQ, enumerable: true }); }
  if (opts.extra) Object.defineProperties(sketch, Object.getOwnPropertyDescriptors(opts.extra));
  window.sketch = sketch;

  const params = new URLSearchParams(location.search), fast = params.has('fast'), still = params.has('still');
  if (params.has('p')) setP(+params.get('p'));
  if (has2 && params.has('q')) setQ(+params.get('q'));

  const raf = fast ? f => setTimeout(() => f(performance.now()), 16) : requestAnimationFrame;
  let tPrev = performance.now(), time = 0;
  const loop = now => { raf(loop); const dt = Math.min(0.05, Math.max(0, (now - tPrev) / 1000)); tPrev = now; if (!still) time += dt; opts.frame?.({ now, dt, time, still, fast }); };
  raf(loop);
  return sketch;
}
