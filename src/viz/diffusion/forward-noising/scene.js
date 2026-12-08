// Forward noising: Dusk.
// Ported from sketches/divine/diffusion/forward-noising.html (codex tag: exact).
import { createGL, head, prog, tex2D, bindTex, bindVAO, mulberry, gaussianPairs, clamp01, smoothstep } from '../../divine/kit/gl.js';
import { createGlow } from '../../divine/kit/glow.js';
import { createSky } from '../../divine/kit/sky.js';
import { MOTE_LIB, MOTE_FS, PCG_GLSL, fluxFor, setMoteUniforms } from '../../divine/kit/motes.js';
import { createSpark } from '../../divine/kit/spark.js';
import { createCaptions } from '../../divine/kit/captions.js';
import { createLens, LENS_GLSL } from '../../divine/kit/lens.js';
import { runScene } from '../../divine/kit/page.js';

const S0 = 0.019;

// Exact Refocus rose-window Gaussian mixture components
function buildComps() {
  const P = [], sp = 0.036;
  const ring = (cx, cy, r, w) => { const n = Math.max(6, Math.round(2 * Math.PI * r / sp)); for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a), w]); } };
  const disc = (cx, cy, R, w) => { P.push([cx, cy, w]); for (let r = sp; r <= R + 1e-6; r += sp) { const n = Math.max(5, Math.round(2 * Math.PI * r / sp)); for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a), w]); } } };
  ring(0, 0, 0.955, 0.6);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; disc(0.80 * Math.cos(a), 0.80 * Math.sin(a), 0.05, 1); }
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6, c = Math.cos(a), s = Math.sin(a), r0 = 0.34, r1 = 0.645;
    for (let u = r0 + 0.02; u <= r1 - 0.02 + 1e-6; u += sp) { const h = 0.098 * Math.sin(Math.PI * (u - r0) / (r1 - r0)); for (let v = -h; v <= h + 1e-6; v += sp) P.push([u * c - v * s, u * s + v * c, 1]); }
  }
  ring(0, 0, 0.235, 0.7);
  disc(0, 0, 0.10, 2.0);
  let tot = 0; P.forEach(c => tot += c[2]);
  const dn = 300, dw = 0.10 * tot / (0.90 * dn), dr = mulberry(77);
  for (let i = 0; i < dn; i++) { const a = dr() * 2 * Math.PI, r = Math.sqrt(0.02 + dr() * 3.3); P.push([r * Math.cos(a), r * Math.sin(a), dw]); }
  return P;
}

// Schedules: t = (1 - p)^2.85 -> (a^2, lambda)
const SCHED_POW = 2.85;
const COS_F0 = Math.cos((0.008 / 1.008) * (Math.PI * 0.5)) ** 2;
function alpha2Linear(t) {
  return Math.max(1e-5, Math.exp(-(0.1 * t + 9.95 * t * t)));
}
function alpha2Cosine(t) {
  const f = Math.cos(((t + 0.008) / 1.008) * (Math.PI * 0.5)) ** 2;
  return Math.max(1e-5, f / COS_F0);
}
function lambdaFromA2(a2) {
  if (a2 >= 1 - 1e-8) return 25.0;
  return Math.max(-11.5129, Math.min(25.0, Math.log(a2 / (1 - a2))));
}

/**
 * Lesson beats, one per step in src/content/curriculum/lessons/diffusion.ts:
 * p is the spark (p = 1 the picture, p = 0 full dusk), sched the schedule.
 */
const BEATS = [
  { p: 1, sched: 'lin' },
  { p: 0.7, sched: 'lin' },
  { p: 0, sched: 'lin' },
  { p: 0.5, sched: 'cos' },
  { p: 0.45, sched: null },
];

/** @param {import('../../divine/host').DivineHost} host */
export function mount(host) {
  const { gl, canvas, coarse, reduced, still, params, maxPoint } = createGL(host.canvas, {}, host.scope);
  host.canvasAttrs({ role: 'slider', 'aria-label': 'Time. Pull the spark down to let noise drown the picture. S swaps the noise schedule.', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' });
  const SIDE = coarse ? 192 : 256, N = SIDE * SIDE;

  const comps = buildComps(), K = comps.length;
  const cdf = new Float64Array(K);
  let totalW = 0;
  for (let k = 0; k < K; k++) { totalW += comps[k][2]; cdf[k] = totalW; }
  for (let k = 0; k < K; k++) cdf[k] /= totalW;

  // Precompute clean samples x0 ~ sum_k w_k N(mu_k, S0^2 I) into RG32F x0Tex
  const x0Data = new Float32Array(N * 2);
  const x0Rnd = mulberry(20261207);
  for (let i = 0; i < N; i++) {
    const u = x0Rnd();
    let lo = 0, hi = K - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid; }
    const u1 = Math.max(1e-9, x0Rnd()), u2 = x0Rnd();
    const r = Math.sqrt(-2 * Math.log(u1)) * S0;
    x0Data[2 * i] = comps[lo][0] + r * Math.cos(2 * Math.PI * u2);
    x0Data[2 * i + 1] = comps[lo][1] + r * Math.sin(2 * Math.PI * u2);
  }
  const x0Tex = tex2D(gl, SIDE, SIDE, gl.RG32F, gl.RG, gl.FLOAT, x0Data, false);

  // Fixed Gaussian noise e ~ N(0, I) from Refocus's seed
  const eData = gaussianPairs(N, 20261206);
  const eTex = tex2D(gl, SIDE, SIDE, gl.RG32F, gl.RG, gl.FLOAT, eData, false);

  let sched = params.get('sched') === 'cos' ? 'cos' : 'lin';
  let schedMix = sched === 'cos' ? 1 : 0;

  function currentSchedule(p) {
    const t = Math.pow(1 - clamp01(p), SCHED_POW);
    const a2Lin = alpha2Linear(t), a2Cos = alpha2Cosine(t);
    const a2 = a2Lin + (a2Cos - a2Lin) * schedMix;
    const lambda = lambdaFromA2(a2);
    const a = Math.sqrt(1 / (1 + Math.exp(-lambda)));
    const s = Math.sqrt(1 / (1 + Math.exp(lambda)));
    return { a2, lambda, a, s, phi: Math.atan2(s, a) };
  }

  const glow = createGlow(gl, { coarse });
  const sky = createSky(gl);
  const lens = createLens(canvas, { reduced });
  const say = createCaptions(host.caption, {
    intro1: 'This is the picture.',
    intro2: 'Pull the light down into the dusk.',
    desc: 'Every grain keeps its own noise, and lets in a little more of it each moment.',
    dusk: 'By full dusk, nothing tells one picture from another.',
    swap: 'Another schedule, another sunset: the same noise, let in at a different pace.',
    hover: 'Each grain travels a quarter of an ellipse, from its place to its own noise.'
  });

  const hasP = params.has('p');
  let introActive = !hasP && !still && !reduced;
  let introTime = 0;
  let introDone = !introActive && (reduced || hasP);
  let introDoneAt = 0;
  let userMovedSpark = hasP || still;
  let swappedOnce = false;
  let swapMsgUntil = -1;
  let currentTime = 0;

  // Sky taps are caught in the capture phase, before the spark's own listener, so tapping the sky never moves the spark.
  let skyTap = null;
  function setSchedule(next, immediate = false) {
    if (next === sched) return;
    sched = next;
    if (immediate || reduced || still) schedMix = sched === 'cos' ? 1 : 0;
    if (!swappedOnce) { swappedOnce = true; swapMsgUntil = currentTime + 5.5; }
  }
  const toggleSchedule = () => setSchedule(sched === 'lin' ? 'cos' : 'lin');

  host.scope.on(canvas, 'pointerdown', e => {
    const r = canvas.getBoundingClientRect(), lx = e.clientX - r.left, ly = e.clientY - r.top;
    const sx = spark.x * r.width, sy = spark.y * r.height;
    const nearSpark = Math.hypot(lx - sx, ly - sy) < 75;
    const inTrackCol = Math.abs(lx - r.width * 0.5) < Math.max(70, r.width * 0.11) && ly >= r.height * 0.42;
    if (!nearSpark && !inTrackCol) {
      e.stopImmediatePropagation();
      skyTap = { id: e.pointerId, x: lx, y: ly, t: performance.now() };
    }
  }, { capture: true });

  const spark = createSpark(canvas, {
    y0: coarse ? 0.785 : 0.82,
    onDown() { introActive = false; userMovedSpark = true; }
  });
  if (reduced && !hasP && !still) spark.set(1);

  host.scope.on(canvas, 'pointerup', e => {
    if (skyTap && e.pointerId === skyTap.id) {
      const r = canvas.getBoundingClientRect(), lx = e.clientX - r.left, ly = e.clientY - r.top;
      if (Math.hypot(lx - skyTap.x, ly - skyTap.y) < 14 && performance.now() - skyTap.t < 500) {
        toggleSchedule();
      }
      skyTap = null;
    }
  });
  host.scope.on(canvas, 'pointercancel', () => { skyTap = null; });

  host.onKey(e => {
    if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      toggleSchedule();
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Enter'].includes(e.key) && e.target === canvas) {
      introActive = false;
      userMovedSpark = true;
    }
  });

  // Lesson steps drive the spark and the schedule to each beat; the reader can
  // still drag the spark or swap the schedule at any time.
  let beat = 0, firstBeat = true;
  host.onStep(i => {
    beat = Math.max(0, Math.min(BEATS.length - 1, i));
    const b = BEATS[beat];
    // On load at the first step, the establishing shot (dusk to the picture) plays instead.
    if (firstBeat) { firstBeat = false; if (i === 0) return; }
    introActive = false;
    introDone = true;
    userMovedSpark = true;
    if (reduced || still) spark.set(b.p); else spark.pT = b.p;
    if (b.sched) setSchedule(b.sched);
  });

  // Mode B mote shader: x = a x0 + s e with a^2 = sigmoid(lambda), s^2 = sigmoid(-lambda)
  const moteP = prog(gl, head({ SIDE }) + MOTE_LIB + LENS_GLSL + `
uniform sampler2D uX0, uE;
uniform float uLambda, uP, uTime, uScale, uDrift;
uniform vec2 uPar;
vec3 glass(vec2 q){
  float r=length(q); float th=atan(q.y,q.x); float kk=floor(th/0.5235988+.5); float par=mod(kk,2.);
  vec3 ruby=vec3(.95,.03,.10), sap=vec3(.04,.16,1.), gold=vec3(1.,.56,.08), emer=vec3(.02,.74,.34), hot=vec3(1.,.78,.48);
  if(r>1.03) return vec3(1.,.80,.52)*.9;
  if(r<.31) return hot*1.6;
  if(r>.865) return gold*1.15;
  if(r>.69) return mix(gold,emer,par)*1.05;
  vec3 c=mix(ruby,sap,par); return mix(c,gold,smoothstep(.55,.66,r)*.35);
}
void main(){
  int id=gl_VertexID;
  ivec2 tc=ivec2(id%SIDE, id/SIDE);
  vec2 x0=texelFetch(uX0,tc,0).xy;
  vec2 e=texelFetch(uE,tc,0).xy;
  float a2=1./(1.+exp(-uLambda));
  float a=sqrt(a2);
  float s=sqrt(1.-a2);
  vec2 pos=a*x0+s*e;
  float h1=rnd(id,0),h2=rnd(id,1),h3=rnd(id,2),h4=rnd(id,3),h5=rnd(id,4);
  float z=h1*2.-1.;
  float foc=smoothstep(.90+.03*h3,.9995,a2);
  pos+=uDrift*(1.-foc)*.03*vec2(sin(uTime*.23+h4*6.283),cos(uTime*.19+h2*6.283));
  vec2 px=lens(pos,z,foc,uScale,uPar,uUnit);
  bool dust=length(x0)>1.03;
  float rF=9.+24.*h2*h2+16.*abs(z), rS=dust?(1.5+1.7*h5):(1.4+2.4*h5*h5);
  vec3 fogc=mix(vec3(.11,.14,.42),vec3(.36,.17,.55),h4);
  fogc=mix(fogc,vec3(.08,.36,.52),step(.93,h5)*.8);
  float mg=smoothstep(.84,.996,a2+.03*(h3-.5));
  float tw=1.+.18*foc*sin(uTime*2.7+h1*60.);
  vec3 col=mix(fogc,glass(x0)*(dust?.45:1.),mg)*(.85+.3*h1)*tw;
  mote(px,foc,rF,rS,col);
}`, MOTE_FS);

  // Analytic quarter-ellipse star trails: x(phi) = cos(phi) x0 + sin(phi) e, 64 segments from 0 to phi
  const TRAIL_CAP = 250, TRAIL_SEGS = 64, STRIDE = 3;
  const idsBuf = new Float32Array(TRAIL_CAP);
  const idsTex = tex2D(gl, TRAIL_CAP, 1, gl.R32F, gl.RED, gl.FLOAT, idsBuf, false);
  const trailP = prog(gl, head({ SIDE, SEGS: TRAIL_SEGS }) + PCG_GLSL + `
uniform sampler2D uX0, uE, uIds;
uniform float uPhi, uA2, uA, uScale, uUnit;
uniform vec2 uRes, uPar;
out vec4 vC;
void main(){
  int seg=gl_VertexID/2, vtx=gl_VertexID&1;
  int th=seg/SEGS, sg=seg%SEGS;
  int id=int(texelFetch(uIds,ivec2(th,0),0).r+.5);
  ivec2 tc=ivec2(id%SIDE, id/SIDE);
  vec2 x0=texelFetch(uX0,tc,0).xy;
  vec2 e=texelFetch(uE,tc,0).xy;
  float u=float(sg+vtx)/float(SEGS);
  float phi=u*uPhi;
  vec2 pos=cos(phi)*x0+sin(phi)*e;
  float h1=rnd(id,0), h3=rnd(id,2);
  float z=h1*2.-1.;
  float foc=smoothstep(.90+.03*h3,.9995,uA2);
  gl_Position=vec4((pos*uScale+uPar*z*(1.-foc)*uUnit*30.)/(uRes*.5),0.,1.);
  float frac=phi/1.5707963;
  vec3 col=mix(vec3(1.,.74,.32),vec3(.28,.38,1.),smoothstep(.15,.9,frac));
  vC=vec4(col*(.08+.52*u*u)*uA,1.);
}`, head() + `in vec4 vC; out vec4 o; void main(){ o=vC; }`);

  let trailCount = 0, trailA = 0;
  function pickTrails(ux, uy, a, s, radius = 0.11) {
    const R2 = radius * radius;
    let n = 0;
    for (let i = 0; i < N && n < TRAIL_CAP; i++) {
      if ((i * 2654435761 >>> 0) % STRIDE !== 0) continue;
      const x = a * x0Data[2 * i] + s * eData[2 * i];
      const y = a * x0Data[2 * i + 1] + s * eData[2 * i + 1];
      const dx = x - ux, dy = y - uy;
      if (dx * dx + dy * dy < R2) idsBuf[n++] = i;
    }
    gl.bindTexture(gl.TEXTURE_2D, idsTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TRAIL_CAP, 1, gl.RED, gl.FLOAT, idsBuf);
    return (trailCount = n);
  }

  let reportKey = '', sawTrails = false;
  function reportBeat(pe, a2) {
    const b = BEATS[beat];
    if (trailCount > 0 && trailA > 0.25) sawTrails = true;
    const met = beat === 0 ? pe > 0.95
      : beat === 1 ? pe > 0.4 && pe < 0.85
      : beat === 2 ? pe < 0.08
      : beat === 3 ? sched === 'cos' && Math.abs(pe - b.p) < 0.1
      : sawTrails;
    const signal = Math.round(Math.sqrt(a2) * 100);
    const notes = [`Schedule: ${sched === 'cos' ? 'cosine' : 'linear'}`, `Signal a = ${(Math.sqrt(a2)).toFixed(2)}, noise s = ${Math.sqrt(1 - a2).toFixed(2)}`];
    const key = met + notes.join() ;
    if (key === reportKey) return;
    reportKey = key;
    host.report({ met, notes });
    host.describe(`Time ${Math.round((1 - pe) * 100)} percent of the way to dusk, ${sched === 'cos' ? 'cosine' : 'linear'} schedule. ${signal} percent of each grain is still the picture. ${pe > 0.9 ? 'The rose window is sharp.' : pe < 0.08 ? 'Only one round glow of noise is left.' : 'The window is dissolving into noise.'}`);
  }

  let prevP = spark.p, descending = false;

  const sketch = runScene(host, {
    spark,
    extra: { K, N },
    set(v) {
      introActive = false;
      introDone = true;
      userMovedSpark = true;
      const p = clamp01(v);
      if (p < prevP - 0.001 || (p < 0.85 && p > 0.4)) descending = true;
      else if (p > prevP + 0.005) descending = false;
      prevP = p;
    },
    frame({ now, dt, time, still: isStill }) {
      currentTime = time;
      if (introActive) {
        introTime += dt;
        spark.pT = Math.min(1, introTime / 5.0);
        if (introTime >= 5.0 && spark.p > 0.992) {
          introActive = false;
          introDone = true;
          introDoneAt = time;
        }
      }

      const pe = spark.step(dt, { now, reduced, still: isStill });
      if (pe < prevP - 0.0004) descending = true;
      else if (pe > prevP + 0.003) descending = false;
      prevP = pe;

      const targetMix = sched === 'cos' ? 1 : 0;
      if (reduced || isStill) schedMix = targetMix;
      else {
        schedMix += (targetMix - schedMix) * Math.min(1, dt * 8);
        if (Math.abs(targetMix - schedMix) < 0.001) schedMix = targetMix;
      }

      const { a2, lambda, a, s, phi } = currentSchedule(pe);
      const par = lens.step(dt);
      const { W, H, res, scale, unit } = glow.begin();

      let trailT = 0;
      const wptr = lens.world(W, H, scale);
      if (wptr && !spark.dragging && phi > 0.025) {
        trailT = pickTrails(wptr[0], wptr[1], a, s, 0.11) ? 1 : 0;
      } else if (phi <= 0.025) {
        trailCount = 0;
      }
      trailA += (trailT - trailA) * Math.min(1, dt * 5);

      if (introActive) {
        say('');
      } else if (trailA > 0.25 && trailCount > 0 && phi > 0.025) {
        say('hover');
      } else if (time < swapMsgUntil) {
        say('swap');
      } else if (pe < 0.08) {
        say('dusk');
      } else if (pe > 0.4 && pe < 0.85 && descending) {
        say('desc');
      } else if (introDone && !userMovedSpark && pe > 0.94) {
        say(time - introDoneAt < 4.0 ? 'intro1' : 'intro2');
      } else {
        say('');
      }
      reportBeat(pe, a2);

      sky.draw({ p: a2, time, unit, res });

      if (trailCount > 0 && trailA > 0.01 && phi > 0.002) {
        bindVAO(gl);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(trailP);
        bindTex(gl, 0, x0Tex, gl.TEXTURE_2D); gl.uniform1i(trailP.u('uX0'), 0);
        bindTex(gl, 1, eTex, gl.TEXTURE_2D); gl.uniform1i(trailP.u('uE'), 1);
        bindTex(gl, 2, idsTex, gl.TEXTURE_2D); gl.uniform1i(trailP.u('uIds'), 2);
        gl.uniform1f(trailP.u('uPhi'), phi);
        gl.uniform1f(trailP.u('uA2'), a2);
        gl.uniform1f(trailP.u('uA'), trailA);
        gl.uniform1f(trailP.u('uScale'), scale);
        gl.uniform1f(trailP.u('uUnit'), unit);
        gl.uniform2f(trailP.u('uRes'), res[0], res[1]);
        gl.uniform2f(trailP.u('uPar'), par[0], par[1]);
        gl.drawArrays(gl.LINES, 0, trailCount * TRAIL_SEGS * 2);
      }

      const foc = smoothstep(0.90, 0.9995, a2);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(moteP);
      bindTex(gl, 0, x0Tex, gl.TEXTURE_2D); gl.uniform1i(moteP.u('uX0'), 0);
      bindTex(gl, 1, eTex, gl.TEXTURE_2D); gl.uniform1i(moteP.u('uE'), 1);
      setMoteUniforms(gl, moteP, { res, unit, maxPoint, flux: fluxFor(foc, { lo: 0, hi: 1 }) });
      gl.uniform1f(moteP.u('uLambda'), lambda);
      gl.uniform1f(moteP.u('uP'), pe);
      gl.uniform1f(moteP.u('uTime'), reduced ? 0 : time);
      gl.uniform1f(moteP.u('uScale'), scale);
      gl.uniform1f(moteP.u('uDrift'), isStill ? 0 : 1);
      gl.uniform2f(moteP.u('uPar'), par[0], par[1]);
      gl.drawArrays(gl.POINTS, 0, N);

      spark.draw(gl, { res, unit, time });

      glow.finish({
        exposure: 1.0, bloom: 0.55 + 0.25 * foc, halation: 0.35,
        rays: 0.04 + 1.1 * foc * foc, grain: (reduced || isStill) ? 0 : 0.035, time
      });
    }
  });
  Object.defineProperty(sketch, 'sched', { get: () => sched, enumerable: true });
}
