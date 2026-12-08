// Many ways back — Diffusion.
// Ported from sketches/divine/diffusion/training-objective.html (codex tag: exact).
import { createGL, head, prog, tex2D, bindTex, bindVAO, mulberry, gaussianPairs, clamp01, smoothstep } from '../../divine/kit/gl.js';
import { createGlow } from '../../divine/kit/glow.js';
import { createSky } from '../../divine/kit/sky.js';
import { MOTE_LIB, MOTE_FS, fluxFor, setMoteUniforms } from '../../divine/kit/motes.js';
import { createSpark } from '../../divine/kit/spark.js';
import { createCaptions } from '../../divine/kit/captions.js';
import { createLens, LENS_GLSL } from '../../divine/kit/lens.js';
import { runScene } from '../../divine/kit/page.js';

/** @param {import('../../divine/host').DivineHost} host */
export function mount(host) {
  const { gl, canvas, coarse, reduced, still, params, maxPoint } = createGL(host.canvas, {}, host.scope);
  host.canvasAttrs({ role: 'slider', 'aria-label': 'Noise guess. Drag to aim the arrow toward the probe, or pull the probe star.', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' });
  const SIDE = coarse ? 192 : 256, N = SIDE * SIDE, M = 4096, S0 = 0.019;
  const LMIN = -6.5, LMAX = 9.0;

  const rawLambda = params.has('lambda') ? parseFloat(params.get('lambda')) : NaN;
  const LAMBDA = Number.isFinite(rawLambda) ? rawLambda : 0.5;
  const a = Math.sqrt(1 / (1 + Math.exp(-LAMBDA)));
  const s = Math.sqrt(1 / (1 + Math.exp(LAMBDA)));
  const pNoise = clamp01((LAMBDA - LMIN) / (LMAX - LMIN));

  // Refocus rose-window Gaussian mixture components
  function buildComps() {
    const P = [], sp = 0.036;
    const ring = (cx, cy, r, w) => {
      const n = Math.max(6, Math.round(2 * Math.PI * r / sp));
      for (let i = 0; i < n; i++) { const ang = i / n * 2 * Math.PI; P.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang), w]); }
    };
    const disc = (cx, cy, R, w) => {
      P.push([cx, cy, w]);
      for (let r = sp; r <= R + 1e-6; r += sp) {
        const n = Math.max(5, Math.round(2 * Math.PI * r / sp));
        for (let i = 0; i < n; i++) { const ang = i / n * 2 * Math.PI; P.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang), w]); }
      }
    };
    ring(0, 0, 0.955, 0.6);
    for (let k = 0; k < 12; k++) { const ang = k * Math.PI / 6; disc(0.80 * Math.cos(ang), 0.80 * Math.sin(ang), 0.05, 1); }
    for (let k = 0; k < 12; k++) {
      const ang = k * Math.PI / 6, c = Math.cos(ang), sn = Math.sin(ang), r0 = 0.34, r1 = 0.645;
      for (let u = r0 + 0.02; u <= r1 - 0.02 + 1e-6; u += sp) {
        const h = 0.098 * Math.sin(Math.PI * (u - r0) / (r1 - r0));
        for (let v = -h; v <= h + 1e-6; v += sp) P.push([u * c - v * sn, u * sn + v * c, 1]);
      }
    }
    ring(0, 0, 0.235, 0.7);
    disc(0, 0, 0.10, 2.0);
    let tot = 0; P.forEach(c => tot += c[2]);
    const dn = 300, dw = 0.10 * tot / (0.90 * dn), dr = mulberry(77);
    for (let i = 0; i < dn; i++) { const ang = dr() * 2 * Math.PI, r = Math.sqrt(0.02 + dr() * 3.3); P.push([r * Math.cos(ang), r * Math.sin(ang), dw]); }
    return P;
  }

  const comps = buildComps(), K = comps.length;
  const cdf = new Float64Array(K);
  let totW = 0;
  for (let k = 0; k < K; k++) totW += comps[k][2];
  let accW = 0;
  for (let k = 0; k < K; k++) { accW += comps[k][2]; cdf[k] = accW / totW; }
  cdf[K - 1] = 1;

  // Precompute clean samples x0Tex (side x side) and noise eTex (Refocus gaussianPairs)
  const x0Data = new Float32Array(N * 2);
  const x0Rng = mulberry(20261207);
  for (let i = 0; i < N; i++) {
    const u = x0Rng();
    let lo = 0, hi = K - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid; }
    const u1 = Math.max(1e-9, x0Rng()), u2 = x0Rng(), r = Math.sqrt(-2 * Math.log(u1)) * S0;
    x0Data[2 * i] = comps[lo][0] + r * Math.cos(2 * Math.PI * u2);
    x0Data[2 * i + 1] = comps[lo][1] + r * Math.sin(2 * Math.PI * u2);
  }
  const eData = gaussianPairs(N, 20261206);
  const x0Tex = tex2D(gl, SIDE, SIDE, gl.RG32F, gl.RG, gl.FLOAT, x0Data, false);
  const eTex = tex2D(gl, SIDE, SIDE, gl.RG32F, gl.RG, gl.FLOAT, eData, false);

  // Posterior state for first M = 4096 clean points
  const exArr = new Float32Array(M), eyArr = new Float32Array(M), piArr = new Float32Array(M);
  const piNorm = new Float32Array(M);
  const piTex = tex2D(gl, M, 1, gl.R32F, gl.RED, gl.FLOAT, piNorm, false);

  let probeX = 0.42, probeY = 0.18;
  let probeTX = 0.42, probeTY = 0.18, probeVX = 0, probeVY = 0;
  let ebarX = 0, ebarY = 0, floorF = 0;

  function updatePosterior(px, py) {
    const invS = 1 / s;
    let mx = -Infinity;
    for (let j = 0; j < M; j++) {
      const ex = (px - a * x0Data[2 * j]) * invS;
      const ey = (py - a * x0Data[2 * j + 1]) * invS;
      exArr[j] = ex; eyArr[j] = ey;
      const lg = -0.5 * (ex * ex + ey * ey);
      piArr[j] = lg;
      if (lg > mx) mx = lg;
    }
    let Z = 0, maxW = 0;
    for (let j = 0; j < M; j++) {
      const w = Math.exp(piArr[j] - mx);
      piArr[j] = w;
      Z += w;
      if (w > maxW) maxW = w;
    }
    const invZ = 1 / (Z || 1), invMax = 1 / (maxW || 1);
    let bx = 0, by = 0;
    for (let j = 0; j < M; j++) {
      const pi = piArr[j] * invZ;
      piNorm[j] = piArr[j] * invMax; // pi_j / max_j pi
      bx += pi * exArr[j];
      by += pi * eyArr[j];
    }
    let F = 0;
    for (let j = 0; j < M; j++) {
      const pi = piArr[j] * invZ;
      const dx = exArr[j] - bx, dy = eyArr[j] - by;
      F += pi * (dx * dx + dy * dy);
    }
    ebarX = bx; ebarY = by; floorF = F;
    gl.bindTexture(gl.TEXTURE_2D, piTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, M, 1, gl.RED, gl.FLOAT, piNorm);
  }
  updatePosterior(probeX, probeY);

  const glow = createGlow(gl, { coarse });
  const sky = createSky(gl);
  const lens = createLens(canvas, { reduced });

  function worldToNorm(wx, wy) {
    const W = canvas.width || 1280, H = canvas.height || 800;
    const sc = Math.min(W, H) * 0.44;
    return [0.5 + (wx * sc) / W, 0.5 - (wy * sc) / H];
  }

  function tailPath(p) {
    const tx = probeX - s * (ebarX + (1 - p) * 1.2);
    const ty = probeY - s * (ebarY + (1 - p) * 0.8);
    return worldToNorm(tx, ty);
  }

  // Secondary draggable handle: probe x (registered BEFORE createSpark so capture phase intercepts near x)
  let draggingProbe = false, probePid = -1, probeGx = 0, probeGy = 0, probeMoved = false, arrowMoved = false;
  function screenToWorld(lx, ly, cw, ch) {
    const W = canvas.width || cw, H = canvas.height || ch, sc = Math.min(W, H) * 0.44;
    return [((lx / (cw || 1) - 0.5) * W) / sc, -((ly / (ch || 1) - 0.5) * H) / sc];
  }
  function worldToCSS(wx, wy, cw, ch) {
    const W = canvas.width || cw, H = canvas.height || ch, sc = Math.min(W, H) * 0.44;
    return [(0.5 + (wx * sc) / W) * cw, (0.5 - (wy * sc) / H) * ch];
  }

  host.scope.on(canvas, 'pointerdown', e => {
    const r = canvas.getBoundingClientRect(), lx = e.clientX - r.left, ly = e.clientY - r.top;
    const [pxCss, pyCss] = worldToCSS(probeX, probeY, r.width, r.height);
    const dProbe = Math.hypot(lx - pxCss, ly - pyCss);
    const [txCss, tyCss] = [spark.x * r.width, spark.y * r.height];
    const dTail = Math.hypot(lx - txCss, ly - tyCss);
    const hitR = coarse ? 54 : 42;
    if (dProbe < hitR && dProbe <= dTail + 6) {
      e.stopImmediatePropagation();
      draggingProbe = true; probePid = e.pointerId; probeMoved = true;
      probeGx = pxCss - lx; probeGy = pyCss - ly;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    } else {
      arrowMoved = true;
    }
  }, true);

  host.scope.on(canvas, 'pointermove', e => {
    if (!draggingProbe || e.pointerId !== probePid) return;
    const r = canvas.getBoundingClientRect();
    const lx = Math.max(r.width * 0.05, Math.min(r.width * 0.95, e.clientX - r.left + probeGx));
    const ly = Math.max(r.height * 0.05, Math.min(r.height * 0.85, e.clientY - r.top + probeGy));
    const [wx, wy] = screenToWorld(lx, ly, r.width, r.height);
    probeTX = wx; probeTY = wy;
  });

  const endProbe = e => { if (draggingProbe && (probePid < 0 || e.pointerId === probePid)) { draggingProbe = false; probePid = -1; } };
  host.scope.on(canvas, 'pointerup', endProbe);
  host.scope.on(canvas, 'pointercancel', endProbe);
  host.scope.on(canvas, 'keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Enter'].includes(e.key)) arrowMoved = true;
  });

  const spark = createSpark(canvas, {
    axis: 'xy',
    path: tailPath,
    fade: 0,
    streak: 0.55,
    onDown() { arrowMoved = true; }
  });

  const say = createCaptions(host.caption, {
    start: 'Pick a point in the static.',
    rays: 'Every point of the picture could have sent its grain here, along its own ray of noise.',
    drag: 'The network sees only where the grain landed. It must guess the ray.',
    floor: 'Its best guess is the average ray. The others still miss it: that spread is a loss it can never lose.'
  });

  const GLASS_GLSL = `
vec3 glass(vec2 q){
  float r=length(q); float th=atan(q.y,q.x); float kk=floor(th/0.5235988+.5); float par=mod(kk,2.);
  vec3 ruby=vec3(.95,.03,.10), sap=vec3(.04,.16,1.), gold=vec3(1.,.56,.08), emer=vec3(.02,.74,.34), hot=vec3(1.,.78,.48);
  if(r>1.03) return vec3(1.,.80,.52)*.9;
  if(r<.31) return hot*1.6;
  if(r>.865) return gold*1.15;
  if(r>.69) return mix(gold,emer,par)*1.05;
  vec3 c=mix(ruby,sap,par); return mix(c,gold,smoothstep(.55,.66,r)*.35);
}`;

  // 1) Static motes at lambda (x = a x0 + s e), dimmed to 30%
  const moteP = prog(gl, head() + MOTE_LIB + LENS_GLSL + GLASS_GLSL + `
uniform sampler2D uX0, uEps;
uniform int uSide;
uniform float uA, uS, uP, uTime, uScale, uDrift, uDim;
uniform vec2 uPar;
void main(){
  int id = gl_VertexID;
  ivec2 ij = ivec2(id % uSide, id / uSide);
  vec2 x0 = texelFetch(uX0, ij, 0).rg;
  vec2 eps = texelFetch(uEps, ij, 0).rg;
  vec2 pos = uA * x0 + uS * eps;
  float h1=rnd(id,0), h2=rnd(id,1), h3=rnd(id,2), h4=rnd(id,3), h5=rnd(id,4);
  float z = h1*2.-1.;
  float foc = smoothstep(.50+.07*h3, .93+.04*h3, uP);
  pos += uDrift*(1.-foc)*.03*vec2(sin(uTime*.23+h4*6.283), cos(uTime*.19+h2*6.283));
  vec2 px = lens(pos, z, foc, uScale, uPar, uUnit);
  bool dust = length(x0) > 1.03;
  float rF = 9.+24.*h2*h2+16.*abs(z), rS = dust ? (1.5+1.7*h5) : (1.4+2.4*h5*h5);
  vec3 fogc = mix(vec3(.11,.14,.42), vec3(.36,.17,.55), h4);
  fogc = mix(fogc, vec3(.08,.36,.52), step(.93,h5)*.8);
  float mg = smoothstep(.62, .95, uP + .10*(h3-.5));
  float tw = 1. + .18*foc*sin(uTime*2.7+h1*60.);
  vec3 col = mix(fogc, glass(x0)*(dust?.45:1.), mg) * (.85+.3*h1) * tw * uDim;
  mote(px, foc, rF, rS, col);
}`, MOTE_FS);

  // 2) 4,096 rays from a*x0_j to probe x, brightness pi_j / max pi, colour glass(x0_j)
  const RAY_SEGS = 12;
  const rayP = prog(gl, head() + GLASS_GLSL + `
uniform sampler2D uX0, uPi;
uniform int uSide, uSegs;
uniform float uA, uScale, uGain;
uniform vec2 uProbe, uRes;
out vec4 vCol;
void main(){
  int seg = gl_VertexID / 2;
  int end = gl_VertexID & 1;
  int j = seg / uSegs;
  int sIdx = seg % uSegs;
  float t = float(sIdx + end) / float(uSegs);
  vec2 x0 = texelFetch(uX0, ivec2(j % uSide, j / uSide), 0).rg;
  float w = texelFetch(uPi, ivec2(j, 0), 0).r;
  vec2 pos = mix(uA * x0, uProbe, t);
  gl_Position = vec4((pos * uScale) / (uRes * 0.5), 0., 1.);
  bool dust = length(x0) > 1.03;
  float env = (0.35 + 0.65 * smoothstep(0.0, 0.10, t)) * (1.0 - 0.92 * t * t);
  vCol = vec4(glass(x0) * (dust ? 0.38 : 1.0) * w * env * uGain, 1.);
}`, head() + `in vec4 vCol; out vec4 o; void main(){ o = vCol; }`);

  // 3) Loss ring around tail: exact radius s * sqrt(L) world units, pulses once within 2% of floor
  const ringP = prog(gl, head() + `
uniform vec2 uCenter, uRes;
uniform float uRad, uPad;
out vec2 vPx;
void main(){
  vec2 q = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2. - 1.;
  vec2 d = q * (uRad + uPad);
  vPx = d;
  gl_Position = vec4(((uCenter + d) / uRes) * 2. - 1., 0., 1.);
}`, head() + `
in vec2 vPx;
uniform float uRad, uUnit, uPad, uPulse, uFloorMix;
out vec4 o;
void main(){
  float r = length(vPx);
  float dr = r - uRad;
  float wCore = 1.25 * uUnit;
  float wHalo = 8.5 * uUnit;
  float fade = 1.0 - smoothstep(uPad * 0.35, uPad * 0.95, abs(dr));
  float core = exp(-(dr * dr) / (2.0 * wCore * wCore)) * (0.90 + 1.15 * uPulse);
  float halo = 0.13 / (1.0 + (dr * dr) / (wHalo * wHalo)) * (1.0 + 0.85 * uPulse) * fade;
  float rimIn = smoothstep(uRad * 0.78, uRad, r) * (1.0 - smoothstep(uRad, uRad + 1.5 * uUnit, r)) * 0.03;
  vec3 colCool = vec3(0.45, 0.74, 1.0);
  vec3 colFloor = vec3(1.0, 0.80, 0.44);
  vec3 col = mix(colCool, colFloor, uFloorMix);
  float a = core + halo + rimIn;
  if (a < 0.0005) discard;
  o = vec4(col * a, 1.);
}`);

  // 4) Luminous arrow from tail (x - s ehat) to probe x
  const arrowP = prog(gl, head() + `
uniform vec2 uTail, uTip, uRes;
uniform float uPad;
out vec2 vPx;
void main(){
  vec2 mn = min(uTail, uTip) - uPad, mx = max(uTail, uTip) + uPad;
  vec2 q = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vec2 p = mix(mn, mx, q);
  vPx = p;
  gl_Position = vec4((p / uRes) * 2. - 1., 0., 1.);
}`, head() + `
in vec2 vPx;
uniform vec2 uTail, uTip;
uniform float uUnit, uFloorMix;
out vec4 o;
float segDist(vec2 p, vec2 a, vec2 b){
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0., 1.);
  return length(pa - ba * h);
}
void main(){
  vec2 d = uTip - uTail;
  float L = length(d);
  if (L < 2.0) discard;
  vec2 dir = d / L, perp = vec2(-dir.y, dir.x);
  float tipStop = min(L * 0.16, 13.0 * uUnit);
  float headLen = min(L * 0.42, 30.0 * uUnit);
  float headW = min(L * 0.24, 14.0 * uUnit);
  vec2 tipIn = uTip - dir * tipStop;
  vec2 w1 = tipIn - dir * headLen + perp * headW;
  vec2 w2 = tipIn - dir * headLen - perp * headW;
  float dShaft = segDist(vPx, uTail, tipIn - dir * (1.5 * uUnit));
  float dHead = min(segDist(vPx, tipIn, w1), segDist(vPx, tipIn, w2));
  float wC = 1.45 * uUnit, wH = 6.5 * uUnit;
  float shaft = exp(-(dShaft * dShaft) / (2.0 * wC * wC)) * 1.10 + 0.14 / (1.0 + (dShaft * dShaft) / (wH * wH));
  float head = exp(-(dHead * dHead) / (2.0 * wC * wC)) * 1.75 + 0.20 / (1.0 + (dHead * dHead) / (wH * wH));
  vec3 col = mix(vec3(0.96, 0.90, 0.76), vec3(1.0, 0.86, 0.48), uFloorMix);
  float val = shaft + head;
  if (val < 0.001) discard;
  o = vec4(col * val, 1.);
}`);

  // 5) Fixed-ish draggable star at probe x
  const starP = prog(gl, head() + `
uniform vec2 uCenter, uRes;
uniform float uHalf;
out vec2 vQ;
void main(){
  vec2 q = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2. - 1.;
  vQ = q;
  gl_Position = vec4(((uCenter + q * uHalf) / uRes) * 2. - 1., 0., 1.);
}`, head() + `
in vec2 vQ;
uniform float uI, uTime;
out vec4 o;
void main(){
  vec2 q = vQ;
  float r = length(q);
  float core = exp(-r * r * 1200.) * 7.5;
  float halo = 0.36 / (1. + r * r * 280.);
  float star = exp(-abs(q.x) * 65.) * exp(-abs(q.y) * 5.5) + exp(-abs(q.y) * 65.) * exp(-abs(q.x) * 5.5);
  float edge = 1. - smoothstep(0.75, 1., max(abs(q.x), abs(q.y)));
  vec3 col = vec3(0.84, 0.93, 1.0) * (core + halo + star * 0.65);
  o = vec4(col * uI * edge * (.94 + .06 * sin(uTime * 2.1)), 1.);
}`);

  let wasAtFloor = false, pulseElapsed = -1;

  // Lesson beats, one per step in src/content/curriculum/lessons/diffusion.ts:
  // p places the arrow's tail on its path (1 = the average ray); probe is x in world units.
  const BEATS = [
    { p: 0, probe: [0.42, 0.18] },
    { p: 0.5, probe: [0.42, 0.18] },
    { p: 1, probe: [0.42, 0.18] },
    { p: 1, probe: [0.39, 0.0] },
  ];
  let beat = 0, firstBeat = true, sawRays = false;
  host.onStep(i => {
    beat = Math.max(0, Math.min(BEATS.length - 1, i));
    const b = BEATS[beat];
    if (firstBeat) { firstBeat = false; if (i === 0 || params.has('p')) return; }
    if (b.probe[0] !== probeTX || b.probe[1] !== probeTY) {
      probeX = probeTX = b.probe[0]; probeY = probeTY = b.probe[1]; probeVX = probeVY = 0;
      updatePosterior(probeX, probeY);
      if (beat === 3) probeMoved = true;
    }
    spark.set(b.p);
    if (b.p > 0) arrowMoved = true;
  });

  let reportKey = '';
  function reportBeat(lossL, atFloor) {
    const met = beat === 0 ? sawRays
      : beat === 1 ? arrowMoved
      : beat === 2 ? atFloor
      : atFloor && probeMoved;
    const notes = [`Loss L = ${lossL.toFixed(2)}`, `Floor F = ${floorF.toFixed(2)}`, `Probe x = (${probeX.toFixed(2)}, ${probeY.toFixed(2)})`];
    const key = met + notes.join();
    if (key === reportKey) return;
    reportKey = key;
    host.report({ met, notes });
    host.describe(`A probe point in the static with rays of noise fanning into it from every part of the picture. The guessed ray's loss is ${lossL.toFixed(2)}; the floor no guess can beat is ${floorF.toFixed(2)}.${atFloor ? ' The guess is the average ray, at the floor.' : ''}`);
  }

  runScene(host, {
    spark,
    ready: true,
    extra: { N, M, lambda: LAMBDA, get probe() { return [probeX, probeY]; } },
    frame({ dt, time, still: isStill }) {
      // Spring probe x (snap under reduced motion or still)
      if (reduced || isStill) {
        if (probeX !== probeTX || probeY !== probeTY) {
          probeX = probeTX; probeY = probeTY; probeVX = probeVY = 0;
          updatePosterior(probeX, probeY);
        }
      } else if (Math.hypot(probeTX - probeX, probeTY - probeY) > 1e-5 || Math.hypot(probeVX, probeVY) > 1e-5) {
        const kPr = 70, cPr = 2 * Math.sqrt(kPr) * 0.55;
        probeVX += (kPr * (probeTX - probeX) - cPr * probeVX) * dt;
        probeVY += (kPr * (probeTY - probeY) - cPr * probeVY) * dt;
        probeX += probeVX * dt; probeY += probeVY * dt;
        updatePosterior(probeX, probeY);
      }

      spark.step(dt, { lim: 1, reduced, still: isStill });
      const par = lens.step(dt);
      const { W, H, res, scale, unit } = glow.begin();

      // Exact tail world coordinates -> ehat = (x - tail) / s -> L(ehat) = |ehat - ebar|^2 + F
      const [tailX, tailY] = spark.world(W, H, scale);
      const ehatX = (probeX - tailX) / s, ehatY = (probeY - tailY) / s;
      const dEx = ehatX - ebarX, dEy = ehatY - ebarY;
      const lossL = dEx * dEx + dEy * dEy + floorF;
      const ringRadWorld = s * Math.sqrt(Math.max(0, lossL));
      const floorRadWorld = s * Math.sqrt(Math.max(0, floorF));

      // Pulse once when reaching within 2% of floor F
      const atFloor = lossL <= 1.02 * floorF + 1e-9;
      if (atFloor && !wasAtFloor) {
        wasAtFloor = true;
        if (!reduced && !isStill) pulseElapsed = 0;
      } else if (lossL > 1.05 * floorF) {
        wasAtFloor = false;
      }
      let pulse = 0;
      if (pulseElapsed >= 0) {
        pulseElapsed += dt;
        if (pulseElapsed >= 0.9) pulseElapsed = -1;
        else {
          const u = pulseElapsed / 0.9;
          pulse = Math.sin(Math.PI * u) * Math.exp(-1.5 * u);
        }
      }

      // Captions
      if (!atFloor && !arrowMoved && (time > 3.0 || probeMoved)) sawRays = true;
      reportBeat(lossL, atFloor);
      if (atFloor) say('floor');
      else if (arrowMoved) say('drag');
      else if (time > 3.0 || probeMoved) say('rays');
      else say('start');

      const tDraw = (reduced || isStill) ? 0 : time;

      // Sky
      sky.draw({ p: pNoise, time: tDraw, unit, res });

      // 1. Dimmed static (30%)
      bindVAO(gl);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(moteP);
      bindTex(gl, 0, x0Tex, gl.TEXTURE_2D); gl.uniform1i(moteP.u('uX0'), 0);
      bindTex(gl, 1, eTex, gl.TEXTURE_2D); gl.uniform1i(moteP.u('uEps'), 1);
      setMoteUniforms(gl, moteP, { res, unit, maxPoint, flux: fluxFor(pNoise) });
      gl.uniform1i(moteP.u('uSide'), SIDE);
      gl.uniform1f(moteP.u('uA'), a); gl.uniform1f(moteP.u('uS'), s);
      gl.uniform1f(moteP.u('uP'), pNoise);
      gl.uniform1f(moteP.u('uTime'), tDraw);
      gl.uniform1f(moteP.u('uScale'), scale);
      gl.uniform1f(moteP.u('uDrift'), (reduced || isStill) ? 0 : 1);
      gl.uniform1f(moteP.u('uDim'), 0.30);
      gl.uniform2f(moteP.u('uPar'), par[0], par[1]);
      gl.drawArrays(gl.POINTS, 0, N);

      // 2. 4,096 rays from a*x0_j to probe x
      gl.useProgram(rayP);
      bindTex(gl, 0, x0Tex, gl.TEXTURE_2D); gl.uniform1i(rayP.u('uX0'), 0);
      bindTex(gl, 1, piTex, gl.TEXTURE_2D); gl.uniform1i(rayP.u('uPi'), 1);
      gl.uniform1i(rayP.u('uSide'), SIDE);
      gl.uniform1i(rayP.u('uSegs'), RAY_SEGS);
      gl.uniform1f(rayP.u('uA'), a);
      gl.uniform1f(rayP.u('uScale'), scale);
      gl.uniform1f(rayP.u('uGain'), coarse ? 0.045 : 0.033);
      gl.uniform2f(rayP.u('uProbe'), probeX, probeY);
      gl.uniform2f(rayP.u('uRes'), res[0], res[1]);
      gl.drawArrays(gl.LINES, 0, M * RAY_SEGS * 2);

      // Screen pixel coords (from centre, +y up) for tail and probe
      const tailPxX = W * 0.5 + tailX * scale, tailPxY = H * 0.5 + tailY * scale;
      const probePxX = W * 0.5 + probeX * scale, probePxY = H * 0.5 + probeY * scale;
      const floorMix = clamp01(1 - (ringRadWorld - floorRadWorld) / Math.max(0.15, s * 0.8));

      // 3. Loss ring around tail (radius s * sqrt(L))
      const ringRadPx = ringRadWorld * scale;
      const ringPad = 72 * unit;
      gl.useProgram(ringP);
      gl.uniform2f(ringP.u('uCenter'), tailPxX, tailPxY);
      gl.uniform2f(ringP.u('uRes'), W, H);
      gl.uniform1f(ringP.u('uRad'), ringRadPx);
      gl.uniform1f(ringP.u('uPad'), ringPad);
      gl.uniform1f(ringP.u('uUnit'), unit);
      gl.uniform1f(ringP.u('uPulse'), pulse);
      gl.uniform1f(ringP.u('uFloorMix'), floorMix);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 4. Arrow from tail to probe x
      gl.useProgram(arrowP);
      gl.uniform2f(arrowP.u('uTail'), tailPxX, tailPxY);
      gl.uniform2f(arrowP.u('uTip'), probePxX, probePxY);
      gl.uniform2f(arrowP.u('uRes'), W, H);
      gl.uniform1f(arrowP.u('uPad'), 32 * unit);
      gl.uniform1f(arrowP.u('uUnit'), unit);
      gl.uniform1f(arrowP.u('uFloorMix'), floorMix);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 5. Probe star at x
      gl.useProgram(starP);
      gl.uniform2f(starP.u('uCenter'), probePxX, probePxY);
      gl.uniform2f(starP.u('uRes'), W, H);
      gl.uniform1f(starP.u('uHalf'), 105 * unit);
      gl.uniform1f(starP.u('uI'), draggingProbe ? 1.15 : 0.85);
      gl.uniform1f(starP.u('uTime'), tDraw);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 6. Spark protagonist at tail (x - s ehat)
      spark.draw(gl, { res, unit, time: tDraw });

      glow.finish({
        exposure: 1.0,
        bloom: 0.62,
        halation: 0.34,
        rays: 0.05,
        grain: (reduced || isStill) ? 0 : 0.035,
        time: tDraw
      });
    }
  });
}
