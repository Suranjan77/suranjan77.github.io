// The frame loop and the scene's handle, in place of the standalone page runner
// (sketches/divine/kit/page.js). The site supplies the chrome (title, codex,
// captions, fallback); this only runs frames, pauses them when the stage is
// hidden or off screen, reports the first painted frame, and exposes p / q.
import { clamp01 } from './gl.js';

/**
 * @param {import('../host').DivineHost} host
 * @param {object} opts  Same options as the sketches' runPage: spark, spark2, set, set2,
 *   p, q, getP, ready, atlas, extra, frame({ now, dt, time, still, fast }).
 */
export function runScene(host, opts = {}) {
  const { scope } = host;
  let fbP = 0, fbQ = 0;
  const setP = v => { const c = clamp01(+v || 0); fbP = c; opts.spark?.set(c); opts.set?.(c); };
  const getP = () => typeof opts.p === 'function' ? opts.p() : opts.getP ? opts.getP() : opts.spark ? opts.spark.p : fbP;
  const has2 = Boolean(opts.spark2 || opts.set2);
  const setQ = v => { const c = clamp01(+v || 0); fbQ = c; opts.spark2?.set(c); opts.set2?.(c); };
  const getQ = () => typeof opts.q === 'function' ? opts.q() : opts.spark2 ? opts.spark2.p : fbQ;

  let rFlag = true;
  if (opts.ready?.then) { rFlag = false; opts.ready.then(() => { rFlag = true; }); }
  const isReady = () => typeof opts.ready === 'function' ? Boolean(opts.ready())
    : opts.ready?.then ? rFlag : opts.ready !== undefined ? Boolean(opts.ready) : opts.atlas ? Boolean(opts.atlas.done) : true;

  const sketch = { get ready() { return isReady(); }, get p() { return getP(); }, set: setP };
  if (has2) { sketch.set2 = setQ; Object.defineProperty(sketch, 'q', { get: getQ, enumerable: true }); }
  if (opts.extra) Object.defineProperties(sketch, Object.getOwnPropertyDescriptors(opts.extra));

  const params = new URLSearchParams(location.search), still = params.has('still');
  if (params.has('p')) setP(+params.get('p'));
  if (has2 && params.has('q')) setQ(+params.get('q'));

  // For tooling and debugging (Playwright audits read window.sketch, as in the sketches).
  window.sketch = sketch;
  scope.add(() => { if (window.sketch === sketch) delete window.sketch; });

  let tPrev = performance.now(), time = 0, painted = false;
  const loop = now => {
    scope.raf(loop);
    if (painted && !host.visible()) { tPrev = now; return; }
    const dt = Math.min(0.05, Math.max(0, (now - tPrev) / 1000)); tPrev = now;
    if (!still) time += dt;
    try {
      opts.frame?.({ now, dt, time, still, fast: false });
    } catch (err) {
      host.fail(err);
      scope.dispose();
      return;
    }
    if (!painted) { painted = true; host.ready(); }
  };
  scope.raf(loop);
  return sketch;
}
