// Spring-damped spark protagonist (1D vertical/horizontal or free 2D) + conflict-free secondary bead.
import { head, prog, bindVAO, clamp01, smoothstep } from './gl.js';

const registry = new WeakMap(), progCache = new WeakMap();

function getProg(gl) {
  let p = progCache.get(gl); if (p) return p;
  p = prog(gl, head() + `uniform vec2 uCenter,uRes; uniform float uHalf; out vec2 vQ;
void main(){ vec2 q=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.; vQ=q; gl_Position=vec4(((uCenter+q*uHalf)/uRes)*2.-1.,0.,1.); }`,
  head() + `in vec2 vQ; uniform float uI,uStretch,uTime,uStreak; uniform int uAxis; uniform vec3 uCol,uStreakCol; out vec4 o;
void main(){
  vec2 q=vQ, qs=uAxis==1?vec2(q.x/(1.+uStretch),q.y):vec2(q.x,q.y/(1.+uStretch));
  float r=length(qs), core=exp(-r*r*1100.)*9., halo=.42/(1.+r*r*260.);
  float star=exp(-abs(q.x)*60.)*exp(-abs(q.y)*5.)+exp(-abs(q.y)*60.)*exp(-abs(q.x)*5.);
  float streak=uAxis==1?exp(-abs(q.x)*80.)*exp(-abs(q.y)*3.):exp(-abs(q.y)*80.)*exp(-abs(q.x)*3.);
  o=vec4((uCol*(core+halo+star*.55)+uStreakCol*streak*uStreak)*uI*(1.-smoothstep(.75,1.,max(abs(q.x),abs(q.y))))*(.93+.07*sin(uTime*2.3)),1.);
}`);
  progCache.set(gl, p); return p;
}

// A press grabs a handle only within reach of it (or, for a one-axis spark, on its rail, which
// moves it along the rail like a slider track). A press anywhere else never moves a handle: it
// goes to the canvas's tap handlers (onCanvasTap) if it ends as a short, still tap.
const REACH = 44, RAIL = 26;
function routerFor(canvas) {
  let entry = registry.get(canvas); if (entry) return entry;
  const list = [], taps = []; let active = null, pid = -1, tap = null;
  registry.set(canvas, (entry = { list, taps }));
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect(), lx = e.clientX - r.left, ly = e.clientY - r.top;
    let chosen = null, best = Infinity, mode = '';
    for (const s of list) {
      if (s._off) continue;
      const [sx, sy] = s._pos(r.width, r.height), d = Math.hypot(lx - sx, ly - sy);
      if (d < (s._reach ?? REACH) && d < best) { best = d; chosen = s; mode = 'grab'; }
    }
    if (!chosen) for (const s of list) if (!s._off && s._onRail(lx, ly, r.width, r.height)) { chosen = s; mode = 'rail'; break; }
    if (!chosen) { tap = { id: e.pointerId, x: lx, y: ly, t: performance.now() }; return; }
    active = chosen; pid = e.pointerId; tap = null;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    chosen._down(lx, ly, r.width, r.height, mode === 'rail');
  });
  canvas.addEventListener('pointermove', e => { if (active && e.pointerId === pid) { const r = canvas.getBoundingClientRect(); active._move(e.clientX - r.left, e.clientY - r.top, r.width, r.height); } });
  const up = e => {
    if (active && (pid < 0 || e.pointerId === pid)) { active._up(); active = null; pid = -1; return; }
    if (tap && e.type === 'pointerup' && e.pointerId === tap.id) {
      const r = canvas.getBoundingClientRect(), lx = e.clientX - r.left, ly = e.clientY - r.top;
      if (Math.hypot(lx - tap.x, ly - tap.y) < 12 && performance.now() - tap.t < 600) for (const fn of taps) fn(lx, ly, r.width, r.height);
    }
    tap = null;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => { for (const s of list) if (s._key(e)) { e.preventDefault(); return; } });
  return entry;
}

/** Call fn(x, y, w, h) (CSS px in the canvas) for a short, still tap that grabbed no handle. */
export function onCanvasTap(canvas, fn) { routerFor(canvas).taps.push(fn); }

export function createSpark(canvas = '#c', opts = {}) {
  const c = typeof canvas === 'string' ? document.querySelector(canvas) : canvas, router = routerFor(c);
  const sec = opts.secondary ?? (router.list.length > 0 || opts.param === 'q' || Array.isArray(opts.keys));
  const axis = opts.axis || 'y', params = new URLSearchParams(location.search), pName = opts.param ?? (sec ? 'q' : 'p');
  const xT0 = opts.x ?? (sec ? 0.08 : 0.5), yT0 = opts.y ?? 0.885;
  const y0 = opts.y0 ?? (sec || axis === 'xy' ? 0.80 : 0.885), y1 = opts.y1 ?? (sec ? 0.30 : (axis === 'xy' ? 0.25 : 0.5));
  const x0 = opts.x0 ?? 0.14, x1 = opts.x1 ?? 0.86, kSp = opts.k ?? 70, cc = 2 * Math.sqrt(kSp) * (opts.damping ?? 0.55);
  const hopOn = opts.hop ?? (!sec && axis !== 'xy'), keys = opts.keys || (sec ? ['[', ']'] : null);
  const baseI = opts.intensity ?? (sec ? 0.5 : 1), streakAmt = opts.streak ?? (sec ? 0 : 0.7);
  const col = opts.color || [1, 0.87, 0.62], sCol = opts.streakColor || [0.45, 0.66, 1];
  const fadeOpt = opts.fade === false ? 0 : (opts.fade ?? ((!sec && axis === 'y' && xT0 === 0.5 && y1 === 0.5) ? 0.9 : 0));
  const pathFn = opts.path || (pp => [x0 + (x1 - x0) * pp, y0 + (y1 - y0) * pp]);

  const initP = clamp01(params.has(pName) ? +params.get(pName) : (opts.init ?? 0));
  let pT = initP, rawP = initP, pv = 0, pe = initP;
  let [nx, ny] = axis === 'xy' ? (opts.initXY || pathFn(initP)) : [xT0, y0 + (y1 - y0) * initP];
  let nxT = nx, nyT = ny, vx = 0, vy = 0, dragging = false, gx = 0, gy = 0, auto = 0;
  let lastTouch = performance.now(), hopAt = 0, hopTm = 0;

  const pos = (w, h) => axis === 'xy' ? [nx * w, ny * h] : axis === 'x' ? [w * (x0 + (x1 - x0) * rawP), h * yT0] : [w * xT0, h * (y0 + (y1 - y0) * rawP)];

  function set(v, xy) {
    clearTimeout(hopTm); auto = 0; pT = rawP = pe = clamp01(v); pv = 0;
    if (axis === 'xy') { const pt = xy || pathFn(pT); nxT = nx = clamp01(pt[0]); nyT = ny = clamp01(pt[1]); vx = vy = 0; }
    lastTouch = performance.now();
    if (!sec) c.setAttribute('aria-valuenow', String(Math.round(pe * 100)));
  }

  function step(dt, st = {}) {
    const lim = st.lim ?? 1, red = !!st.reduced, still = !!st.still, now = st.now ?? performance.now();
    if (auto) {
      pT = red ? (auto > 0 ? 1 : 0) : clamp01(pT + auto * dt / 9);
      if (red || pT >= 1 || pT <= 0) auto = 0;
      if (axis === 'xy') [nxT, nyT] = pathFn(pT);
    }
    if (hopOn && !red && !still && !dragging && pT < 0.02 && now - lastTouch > 7000 && now - hopAt > 9000) {
      hopAt = now; pv = -0.7; hopTm = setTimeout(() => { pv = 2.6; }, 240);
    }
    if (axis === 'xy') {
      if (red || still) { nx = nxT; ny = nyT; vx = vy = 0; }
      else { vx += (kSp * (nxT - nx) - cc * vx) * dt; nx = clamp01(nx + vx * dt); vy += (kSp * (nyT - ny) - cc * vy) * dt; ny = clamp01(ny + vy * dt); }
      pv = Math.hypot(vx, vy); if (dragging) pT = clamp01((nx - x0) / ((x1 - x0) || 1)); rawP = pT;
    } else {
      if (red || still) { rawP = pT; pv = 0; } else { pv += (kSp * (pT - rawP) - cc * pv) * dt; rawP += pv * dt; }
      rawP = Math.max(-0.06, Math.min(1, rawP));
    }
    pe = Math.max(0, Math.min(lim, rawP));
    if (!sec) c.setAttribute('aria-valuenow', String(Math.round(pe * 100)));
    return pe;
  }

  function draw(gl, o = {}) {
    const [W, H] = o.res || [gl.drawingBufferWidth, gl.drawingBufferHeight], unit = o.unit ?? (Math.min(W, H) / 900);
    const cw = c.clientWidth || W, ch = c.clientHeight || H, [cx, cy] = pos(cw, ch);
    const vis = typeof fadeOpt === 'function' ? fadeOpt(pe) : (1 - smoothstep(0.88, 1, pe) * fadeOpt);
    const inten = (o.intensity ?? baseI) * (o.dim ?? 1) * vis * (dragging ? 1.25 : 1);
    if (inten <= 0.001) return;
    const sp = getProg(gl);
    bindVAO(gl); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(sp);
    gl.uniform2f(sp.u('uCenter'), cx * (W / cw), H - cy * (H / ch)); gl.uniform2f(sp.u('uRes'), W, H);
    gl.uniform1f(sp.u('uHalf'), (o.size ?? (sec ? 135 : 190)) * unit); gl.uniform1f(sp.u('uI'), inten);
    gl.uniform1f(sp.u('uStretch'), Math.min(1.8, Math.abs(pv) * 0.55)); gl.uniform1f(sp.u('uTime'), o.time ?? 0);
    gl.uniform1f(sp.u('uStreak'), o.streak ?? streakAmt);
    gl.uniform1i(sp.u('uAxis'), axis === 'x' || (axis === 'xy' && Math.abs(vx) > Math.abs(vy)) ? 1 : 0);
    gl.uniform3f(sp.u('uCol'), col[0], col[1], col[2]); gl.uniform3f(sp.u('uStreakCol'), sCol[0], sCol[1], sCol[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const inst = {
    _sec: sec, _pos: pos, _reach: opts.reach, get _off() { return opts.enabled === false || (typeof opts.enabled === 'function' && !opts.enabled()); },
    _onRail(lx, ly, w, h) {
      if (axis === 'xy' || opts.rail === false) return false;
      const band = opts.railBand ?? RAIL;
      if (axis === 'y') { const ya = h * Math.min(y0, y1), yb = h * Math.max(y0, y1); return Math.abs(lx - w * xT0) < band && ly > ya - band && ly < yb + band; }
      const xa = w * Math.min(x0, x1), xb = w * Math.max(x0, x1); return Math.abs(ly - h * yT0) < band && lx > xa - band && lx < xb + band;
    },
    _down(lx, ly, w, h, onRail = false) {
      dragging = true; auto = 0; lastTouch = performance.now();
      const [sx, sy] = pos(w, h);
      gx = onRail ? 0 : sx - lx; gy = onRail ? 0 : sy - ly;
      this._move(lx, ly, w, h); opts.onDown?.(pe, [nx, ny]);
    },
    _move(lx, ly, w, h) {
      lastTouch = performance.now(); const tx = lx + gx, ty = ly + gy;
      if (axis === 'xy') {
        nxT = Math.max(opts.minX ?? 0.04, Math.min(opts.maxX ?? 0.96, tx / (w || 1)));
        nyT = Math.max(opts.minY ?? 0.04, Math.min(opts.maxY ?? 0.85, ty / (h || 1)));
        pT = clamp01((nxT - x0) / ((x1 - x0) || 1));
      } else pT = clamp01(axis === 'x' ? (tx / (w || 1) - x0) / (x1 - x0) : (ty / (h || 1) - y0) / (y1 - y0));
    },
    _up() { dragging = false; opts.onUp?.(pe, [nx, ny]); },
    _key(e) {
      const rawK = e.key, k = (keys && keys[0] === '[' && keys[1] === ']') ? (rawK === '{' ? '[' : rawK === '}' ? ']' : rawK) : rawK, d = e.shiftKey ? 0.15 : 0.04;
      if (keys) { if (k !== keys[0] && k !== keys[1]) return false; pT = clamp01(pT + (k === keys[1] ? d : -d)); lastTouch = performance.now(); opts.onUp?.(pT, [nx, ny]); return true; }
      if (k === 'Home') return (set(0), true);
      if (k === 'End') return (set(1), true);
      if (k === ' ' || k === 'Enter') { auto = pT > 0.5 ? -1 : 1; lastTouch = performance.now(); return true; }
      if (axis === 'xy') {
        const loX = opts.minX ?? 0.04, hiX = opts.maxX ?? 0.96, loY = opts.minY ?? 0.04, hiY = opts.maxY ?? 0.85;
        if (k === 'ArrowRight' || k === 'ArrowLeft') nxT = Math.max(loX, Math.min(hiX, nxT + (k === 'ArrowRight' ? d : -d)));
        else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowDown' || k === 'PageDown') nyT = Math.max(loY, Math.min(hiY, nyT + (k === 'ArrowUp' || k === 'PageUp' ? -d : d)));
        else return false;
        pT = clamp01((nxT - x0) / ((x1 - x0) || 1));
      } else if (k === 'ArrowUp' || k === 'ArrowRight' || k === 'PageUp') pT = clamp01(pT + d);
      else if (k === 'ArrowDown' || k === 'ArrowLeft' || k === 'PageDown') pT = clamp01(pT - d);
      else return false;
      lastTouch = performance.now(); return true;
    },
    set, step, update: step, draw,
    world(W, H, scale = Math.min(W, H) * 0.44) {
      const cw = c.clientWidth || W, ch = c.clientHeight || H, [cx, cy] = pos(cw, ch);
      return [((cx / cw - 0.5) * W) / scale, -((cy / ch - 0.5) * H) / scale];
    },
    get p() { return pe; }, get pe() { return pe; }, get raw() { return rawP; },
    get pT() { return pT; }, set pT(v) { pT = clamp01(v); }, get v() { return pv; },
    get x() { return axis === 'xy' ? nx : (axis === 'x' ? x0 + (x1 - x0) * pe : xT0); },
    get y() { return axis === 'xy' ? ny : (axis === 'y' ? y0 + (y1 - y0) * pe : yT0); },
    get dragging() { return dragging; }, get lastTouch() { return lastTouch; }
  };
  router.list.push(inst); return inst;
}

export const createBead = (canvas = '#c', opts = {}) =>
  createSpark(canvas, { secondary: true, x: 0.08, y0: 0.80, y1: 0.30, keys: ['[', ']'], intensity: 0.5, streak: 0, hop: false, fade: 0, param: 'q', ...opts });
