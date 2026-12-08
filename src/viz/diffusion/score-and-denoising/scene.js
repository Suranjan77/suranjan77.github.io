// Score and denoising: Where did you come from?
// Ported from sketches/divine/diffusion/score-and-denoising.html (codex tag: exact).
import { createGL, head, prog, tex2D, mulberry, gaussianPairs, clamp01, smoothstep } from '../../divine/kit/gl.js';
import { createGlow } from '../../divine/kit/glow.js';
import { createSky } from '../../divine/kit/sky.js';
import { MOTE_LIB, MOTE_FS, fluxFor, setMoteUniforms } from '../../divine/kit/motes.js';
import { createSpark, createBead } from '../../divine/kit/spark.js';
import { createCaptions } from '../../divine/kit/captions.js';
import { createLens, LENS_GLSL } from '../../divine/kit/lens.js';
import { runScene } from '../../divine/kit/page.js';

/** @param {import('../../divine/host').DivineHost} host */
export function mount(host) {
  const { gl, canvas, coarse, reduced, maxPoint } = createGL(host.canvas, {}, host.scope);
  host.canvasAttrs({ role: 'slider', 'aria-label': 'Grain position in the static. Drag anywhere or use the arrow keys; [ and ] change the noise level.', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '68' });
  const SIDE = coarse ? 192 : 256, N = SIDE * SIDE, S0 = 0.019;
  const LMIN = -6.5, LMAX = 9.0;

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

  const comps = buildComps(), K = comps.length;
  const compX = new Float32Array(K), compY = new Float32Array(K);
  const compW = new Float32Array(K), compLogW = new Float32Array(K);
  const compCdf = new Float32Array(K), compPane = new Int16Array(K);

  let totalW = 0;
  for (let k = 0; k < K; k++) totalW += comps[k][2];
  let accW = 0;
  const dustStart = K - 300;
  for (let k = 0; k < K; k++) {
    const cx = comps[k][0], cy = comps[k][1], w = comps[k][2];
    compX[k] = cx; compY[k] = cy; compW[k] = w; compLogW[k] = Math.log(w);
    accW += w / totalW; compCdf[k] = accW;
    const r = Math.hypot(cx, cy);
    if (k >= dustStart || r < 0.26 || r > 0.90) compPane[k] = -1;
    else compPane[k] = ((Math.round(Math.atan2(cy, cx) / (Math.PI / 6)) % 12) + 12) % 12;
  }
  compCdf[K - 1] = 1;

  function cleanDensity(gx, gy) {
    const inv2s2 = 0.5 / (S0 * S0);
    let rho = 0;
    for (let k = 0; k < K; k++) {
      const dx = gx - compX[k], dy = gy - compY[k];
      rho += compW[k] * Math.exp(-(dx * dx + dy * dy) * inv2s2);
    }
    return rho;
  }

  let maxCleanRho = 0;
  for (let k = 0; k < dustStart; k++) {
    const r = cleanDensity(compX[k], compY[k]);
    if (r > maxCleanRho) maxCleanRho = r;
  }

  // Precompute clean window samples (x0.x, x0.y, component index k) and fixed noise e
  const x0Data = new Float32Array(N * 4);
  const rng = mulberry(20261207);
  for (let i = 0; i < N; i++) {
    const u = rng();
    let lo = 0, hi = K - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (compCdf[mid] < u) lo = mid + 1; else hi = mid;
    }
    const g1 = Math.max(1e-9, rng()), g2 = rng(), gr = Math.sqrt(-2 * Math.log(g1));
    const gx = gr * Math.cos(2 * Math.PI * g2), gy = gr * Math.sin(2 * Math.PI * g2);
    x0Data[i * 4] = compX[lo] + S0 * gx;
    x0Data[i * 4 + 1] = compY[lo] + S0 * gy;
    x0Data[i * 4 + 2] = lo;
  }
  const x0Tex = tex2D(gl, SIDE, SIDE, gl.RGBA32F, gl.RGBA, gl.FLOAT, x0Data, false);
  const eTex = tex2D(gl, SIDE, SIDE, gl.RG32F, gl.RG, gl.FLOAT, gaussianPairs(N, 20261206), false);

  const wData = new Float32Array(1024);
  const wTex = tex2D(gl, 1024, 1, gl.R32F, gl.RED, gl.FLOAT, wData, false);
  const logPost = new Float32Array(K);
  const paneWeights = new Float32Array(12);

  function posteriorFor(x, y, lambda) {
    const a2 = 1 / (1 + Math.exp(-lambda)), a = Math.sqrt(a2), s2 = 1 - a2, s = Math.sqrt(s2);
    const v = a2 * S0 * S0 + s2, inv2v = 0.5 / v;
    let mx = -1e30;
    for (let k = 0; k < K; k++) {
      const dx = x - a * compX[k], dy = y - a * compY[k];
      const lg = -(dx * dx + dy * dy) * inv2v + compLogW[k];
      logPost[k] = lg;
      if (lg > mx) mx = lg;
    }
    let Z = 0, sumX = 0, sumY = 0;
    paneWeights.fill(0);
    for (let k = 0; k < K; k++) {
      const u = Math.exp(logPost[k] - mx);
      wData[k] = u;
      Z += u;
      sumX += u * compX[k];
      sumY += u * compY[k];
      const pane = compPane[k];
      if (pane >= 0) paneWeights[pane] += u;
    }
    const invZ = 1 / Z;
    const mX = sumX * invZ, mY = sumY * invZ;
    const scoreX = (a * mX - x) / v, scoreY = (a * mY - y) / v;
    const tweedieX = (x + s2 * scoreX) / a, tweedieY = (y + s2 * scoreY) / a;

    let top1 = 0, top2 = 0;
    for (let i = 0; i < 12; i++) {
      const pw = paneWeights[i] * invZ;
      if (pw > top1) { top2 = top1; top1 = pw; }
      else if (pw > top2) { top2 = pw; }
    }
    return { a, s, v, scoreX, scoreY, tweedieX, tweedieY, top1, top2 };
  }

  function worldToNorm(wx, wy) {
    const cw = canvas.clientWidth || 1280;
    const ch = canvas.clientHeight || 800;
    const sc = Math.min(cw, ch) * 0.44;
    return [clamp01(0.5 + (wx * sc) / cw), clamp01(0.5 - (wy * sc) / ch)];
  }

  const glow = createGlow(gl, { coarse });
  const sky = createSky(gl);
  const lens = createLens(canvas, { reduced });

  let hasDragged = false, shownFirstDrag = false;
  const spark = createSpark(canvas, {
    axis: 'xy', init: 0.68, fade: 0,
    path: pp => worldToNorm(-1 + 2 * pp, 0.2),
    onDown() { hasDragged = true; }
  });
  host.scope.on(canvas, 'keydown', e => {
    if (/^Arrow|^Page|Home|End| |Enter/.test(e.key)) hasDragged = true;
  });
  const bead = createBead(canvas, { init: 0.4 });
  // A hidden range for screen readers and keyboard users (the bead's twin).
  const beadAria = document.createElement('input');
  Object.assign(beadAria, { type: 'range', min: '0', max: '100', value: '40', className: 'sr-only' });
  beadAria.setAttribute('aria-label', 'Noise level. Press [ and ] to adjust');
  host.overlay.appendChild(beadAria);
  host.scope.on(beadAria, 'input', () => bead.set(beadAria.value / 100));

  // Lesson steps place the grain (world units) and the noise level (bead q) for
  // each beat; the reader can still move either light at any time.
  const BEATS = [
    { xy: null, q: 0.4 },
    { xy: [0.43, 0.25], q: 0.9 },
    { xy: [-0.56, -0.14], q: 0.8 },
    { xy: [-0.44, 0.12], q: 0.7 },
    { xy: [-0.44, 0.12], q: 0.1 },
  ];
  let beat = 0, firstBeat = true;
  host.onStep(i => {
    beat = Math.max(0, Math.min(BEATS.length - 1, i));
    const b = BEATS[beat];
    if (firstBeat) { firstBeat = false; if (i === 0) return; }
    if (b.xy) { spark.set(0, worldToNorm(b.xy[0], b.xy[1])); hasDragged = shownFirstDrag = true; }
    if (reduced) bead.set(b.q); else bead.pT = b.q;
  });

  const say = createCaptions(host.caption, {
    start: 'Pick up one grain of the static.',
    firstDrag: 'The light shows every place in the picture it could have come from.',
    split: 'Between two panes, it could have come from either.',
    empty: 'The best guess is the middle of what might have been, which may be nowhere at all.',
    highNoise: 'With more noise, the guess retreats to the middle of everything.',
    lowNoise: 'With less noise, it grows certain.'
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

  const staticP = prog(gl, head() + MOTE_LIB + LENS_GLSL + GLASS_GLSL + `
uniform sampler2D uX0, uE;
uniform int uSide;
uniform float uA, uS, uP, uTime, uScale, uDrift;
uniform vec2 uPar;
void main(){
  int id=gl_VertexID;
  ivec2 tid=ivec2(id%uSide, id/uSide);
  vec2 x0=texelFetch(uX0,tid,0).xy;
  vec2 e=texelFetch(uE,tid,0).xy;
  vec2 pos=uA*x0+uS*e;
  float h1=rnd(id,0),h2=rnd(id,1),h3=rnd(id,2),h4=rnd(id,3),h5=rnd(id,4);
  float z=h1*2.-1.;
  float foc=smoothstep(.50+.07*h3,.93+.04*h3,uP);
  pos+=uDrift*(1.-foc)*.03*vec2(sin(uTime*.23+h4*6.283),cos(uTime*.19+h2*6.283));
  vec2 px=lens(pos,z,foc,uScale,uPar,uUnit);
  bool dust=length(x0)>1.03;
  float rF=9.+24.*h2*h2+16.*abs(z), rS=dust?(1.5+1.7*h5):(1.4+2.4*h5*h5);
  vec3 fogc=mix(vec3(.11,.14,.42),vec3(.36,.17,.55),h4);
  fogc=mix(fogc,vec3(.08,.36,.52),step(.93,h5)*.8);
  float mg=smoothstep(.62,.95,uP+.10*(h3-.5));
  float tw=1.+.18*foc*sin(uTime*2.7+h1*60.);
  float dim=0.35*(0.3745/mix(0.3745,1.59,foc))*(1.0-0.68*smoothstep(0.5,0.9,uP));
  vec3 col=mix(fogc,glass(x0)*(dust?.45:1.),mg)*(.85+.3*h1)*tw*dim;
  mote(px,foc,rF,rS,col);
}`, MOTE_FS);

  const cleanP = prog(gl, head() + MOTE_LIB + LENS_GLSL + GLASS_GLSL + `
uniform sampler2D uX0, uW;
uniform int uSide;
uniform float uTime, uScale;
uniform vec2 uPar;
void main(){
  int id=gl_VertexID;
  ivec2 tid=ivec2(id%uSide, id/uSide);
  vec4 x0s=texelFetch(uX0,tid,0);
  vec2 x0=x0s.xy;
  int k=int(x0s.z+0.5);
  float wTilde=texelFetch(uW,ivec2(k,0),0).r;
  float h1=rnd(id,0),h5=rnd(id,4);
  float z=h1*2.-1.;
  vec2 px=lens(x0,z,1.,uScale,uPar,uUnit);
  bool dust=length(x0)>1.03;
  float rF=9., rS=dust?(1.5+1.7*h5):(1.4+2.4*h5*h5);
  float tw=1.+.18*sin(uTime*2.7+h1*60.);
  vec3 col=glass(x0)*(dust?.45:1.)*(.85+.3*h1)*tw*0.04*(1.+30.*wTilde);
  mote(px,1.,rF,rS,col);
}`, MOTE_FS);

  const segP = prog(gl, head() + `
uniform vec2 uP0, uP1, uRes;
uniform float uWidth, uUnit;
out vec2 vLocal; out float vLen;
void main(){
  vec2 d=uP1-uP0; float L=length(d); vLen=L;
  vec2 dir=L>1e-4?d/L:vec2(1.,0.), perp=vec2(-dir.y,dir.x);
  float side=(gl_VertexID&1)==0?-1.:1.;
  float end=(gl_VertexID>>1)==0?0.:1.;
  vec2 pos=mix(uP0,uP1,end)+dir*(end==0.?-uWidth:uWidth)+perp*side*uWidth;
  vLocal=vec2(mix(-uWidth,L+uWidth,end),side*uWidth);
  gl_Position=vec4(pos/(uRes*0.5),0.,1.);
}`, head() + `
in vec2 vLocal; in float vLen;
uniform vec3 uCol;
uniform float uUnit, uAlpha, uCoreSharp;
out vec4 o;
void main(){
  float dx=max(0.,max(-vLocal.x,vLocal.x-vLen));
  float d=length(vec2(dx,vLocal.y))/uUnit;
  float core=exp(-d*d*uCoreSharp);
  float halo=0.22/(1.+d*d*0.045);
  o=vec4(uCol*(core+halo)*uAlpha,1.);
}`);

  const guessP = prog(gl, head() + `
uniform vec2 uCenter, uRes; uniform float uHalf; out vec2 vQ;
void main(){ vec2 q=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.; vQ=q; gl_Position=vec4(((uCenter+q*uHalf)/uRes)*2.-1.,0.,1.); }`,
  head() + `
in vec2 vQ; uniform float uI, uTime; uniform vec3 uCol; out vec4 o;
void main(){
  vec2 q=vQ;
  float r=length(q), core=exp(-r*r*1100.)*9., halo=.42/(1.+r*r*260.);
  float star=exp(-abs(q.x)*60.)*exp(-abs(q.y)*5.)+exp(-abs(q.y)*60.)*exp(-abs(q.x)*5.);
  o=vec4(uCol*(core+halo+star*.55)*uI*(1.-smoothstep(.75,1.,max(abs(q.x),abs(q.y))))*(.93+.07*sin(uTime*2.3)),1.);
}`);

  function drawSeg(px0, py0, px1, py1, res, unit, col, alpha, coreSharp = 0.35, width = 14) {
    gl.useProgram(segP);
    gl.uniform2f(segP.u('uP0'), px0, py0);
    gl.uniform2f(segP.u('uP1'), px1, py1);
    gl.uniform2f(segP.u('uRes'), res[0], res[1]);
    gl.uniform1f(segP.u('uWidth'), width * unit);
    gl.uniform1f(segP.u('uUnit'), unit);
    gl.uniform3f(segP.u('uCol'), col[0], col[1], col[2]);
    gl.uniform1f(segP.u('uAlpha'), alpha);
    gl.uniform1f(segP.u('uCoreSharp'), coreSharp);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  let reportKey = '';
  function reportBeat(q, post, isSplit, isEmptyGuess, grainStillSec) {
    const met = beat === 0 ? hasDragged
      : beat === 1 ? q > 0.75 && post.top1 > 0.6
      : beat === 2 ? isSplit
      : beat === 3 ? isEmptyGuess && grainStillSec >= 1.5
      : q < 0.25;
    const a2 = post.a * post.a;
    const notes = [
      `Noise level: a² = ${a2.toFixed(2)}`,
      `Likeliest pane: ${Math.round(post.top1 * 100)}%, next ${Math.round(post.top2 * 100)}%`,
      `Best guess x̂₀ = (${post.tweedieX.toFixed(2)}, ${post.tweedieY.toFixed(2)})${isEmptyGuess ? ', in empty glass' : ''}`,
    ];
    const key = met + notes.join();
    if (key === reportKey) return;
    reportKey = key;
    host.report({ met, notes });
    host.describe(`One grain of static at noise level a squared ${a2.toFixed(2)}. ${isSplit ? 'It could have come from either of two panes.' : post.top1 > 0.6 ? 'One pane is the likely origin.' : 'Many places in the window could be its origin.'} ${isEmptyGuess ? 'The best guess lands where there is no glass.' : 'The best guess lands on the glass.'}`);
  }

  let shownHighNoise = false, shownLowNoise = false;
  let prevGx = NaN, prevGy = NaN, stillSince = 0, holdCapUntil = 0;

  runScene(host, {
    spark, spark2: bead, extra: { K, N },
    frame({ now, dt, time, still }) {
      spark.step(dt, { reduced, still, now });
      const q = bead.step(dt, { reduced, still, now });
      beadAria.value = String(Math.round(q * 100));
      const par = lens.step(dt);

      const { W, H, res, scale, unit } = glow.begin();
      const [gx, gy] = spark.world(W, H, scale);
      const lambda = -4 + 10 * q;
      const pWorld = clamp01((lambda - LMIN) / (LMAX - LMIN));

      const post = posteriorFor(gx, gy, lambda);
      gl.bindTexture(gl.TEXTURE_2D, wTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1, gl.RED, gl.FLOAT, wData);

      // Track grain stillness for empty-glass caption
      if (Number.isNaN(prevGx) || Math.hypot(gx - prevGx, gy - prevGy) > 0.004 || spark.dragging) {
        prevGx = gx; prevGy = gy; stillSince = now;
      }
      const grainStillSec = still ? 2.0 : (now - stillSince) / 1000;
      const guessRho = cleanDensity(post.tweedieX, post.tweedieY);
      const isEmptyGuess = guessRho < 0.05 * maxCleanRho;
      const isSplit = post.top1 > 0.3 && post.top2 > 0.3;
      reportBeat(q, post, isSplit, isEmptyGuess, grainStillSec);

      if (q < 0.25 && !shownHighNoise && time > 0.02) {
        shownHighNoise = true;
        holdCapUntil = now + 3800;
        say('highNoise');
      } else if (q > 0.75 && !shownLowNoise && time > 0.02) {
        shownLowNoise = true;
        holdCapUntil = now + 3800;
        say('lowNoise');
      } else if (now >= holdCapUntil) {
        if (hasDragged && isSplit) {
          say('split');
        } else if (hasDragged && isEmptyGuess && grainStillSec >= 1.5) {
          say('empty');
        } else if (hasDragged && !shownFirstDrag) {
          shownFirstDrag = true;
          holdCapUntil = now + 2600;
          say('firstDrag');
        } else if (!hasDragged && time > 0.02 && say.key === '') {
          say('start');
        }
      }

      sky.draw({ p: pWorld, time: reduced ? 0 : time, unit, res });

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      // 1. Static at bead's noise level, dimmed to 35%
      gl.useProgram(staticP);
      gl.bindTexture(gl.TEXTURE_2D, x0Tex);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x0Tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, eTex);
      gl.uniform1i(staticP.u('uX0'), 0);
      gl.uniform1i(staticP.u('uE'), 1);
      gl.uniform1i(staticP.u('uSide'), SIDE);
      setMoteUniforms(gl, staticP, { res, unit, maxPoint, flux: fluxFor(pWorld) });
      gl.uniform1f(staticP.u('uA'), post.a);
      gl.uniform1f(staticP.u('uS'), post.s);
      gl.uniform1f(staticP.u('uP'), pWorld);
      gl.uniform1f(staticP.u('uTime'), reduced ? 0 : time);
      gl.uniform1f(staticP.u('uScale'), scale);
      gl.uniform1f(staticP.u('uDrift'), (still || reduced) ? 0 : 1);
      gl.uniform2f(staticP.u('uPar'), par[0], par[1]);
      gl.drawArrays(gl.POINTS, 0, N);

      // 2. Clean window as a ghost at 4% * (1 + 30 w_tilde_k)
      gl.useProgram(cleanP);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x0Tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wTex);
      gl.uniform1i(cleanP.u('uX0'), 0);
      gl.uniform1i(cleanP.u('uW'), 1);
      gl.uniform1i(cleanP.u('uSide'), SIDE);
      setMoteUniforms(gl, cleanP, { res, unit, maxPoint, flux: 0.095 });
      gl.uniform1f(cleanP.u('uTime'), reduced ? 0 : time);
      gl.uniform1f(cleanP.u('uScale'), scale);
      gl.uniform2f(cleanP.u('uPar'), par[0], par[1]);
      gl.drawArrays(gl.POINTS, 0, N);

      // 3. Thread of light joining grain and Tweedie guess
      const gpx = gx * scale, gpy = gy * scale;
      const tpx = post.tweedieX * scale, tpy = post.tweedieY * scale;
      if (Math.hypot(tpx - gpx, tpy - gpy) > 1.5 * unit) {
        drawSeg(gpx, gpy, tpx, tpy, res, unit, [1.0, 0.90, 0.72], 0.22, 1.1, 7);
      }

      // 4. Score arrow of light: length 0.15 * v * |score| capped at 0.3 world units
      const sMag = Math.hypot(post.scoreX, post.scoreY);
      const arrowLen = Math.min(0.3, 0.15 * post.v * sMag);
      if (arrowLen > 0.002 && sMag > 1e-6) {
        const dx = post.scoreX / sMag, dy = post.scoreY / sMag;
        const tipX = (gx + dx * arrowLen) * scale, tipY = (gy + dy * arrowLen) * scale;
        drawSeg(gpx, gpy, tipX, tipY, res, unit, [0.05, 0.78, 1.0], 1.45, 1.3, 7);
        const headW = Math.min(arrowLen * 0.45, 0.055) * scale;
        const ang = 0.58;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const w1x = -(dx * ca - dy * sa) * headW, w1y = -(dy * ca + dx * sa) * headW;
        const w2x = -(dx * ca + dy * sa) * headW, w2y = -(dy * ca - dx * sa) * headW;
        drawSeg(tipX, tipY, tipX + w1x, tipY + w1y, res, unit, [0.05, 0.78, 1.0], 1.45, 1.6, 6);
        drawSeg(tipX, tipY, tipX + w2x, tipY + w2y, res, unit, [0.05, 0.78, 1.0], 1.45, 1.6, 6);
      }

      // 5. Guess spark (half size, warm white) at Tweedie's mean
      gl.useProgram(guessP);
      gl.uniform2f(guessP.u('uCenter'), W * 0.5 + tpx, H * 0.5 + tpy);
      gl.uniform2f(guessP.u('uRes'), res[0], res[1]);
      gl.uniform1f(guessP.u('uHalf'), 65 * unit);
      gl.uniform1f(guessP.u('uI'), 0.65);
      gl.uniform1f(guessP.u('uTime'), reduced ? 0 : time);
      gl.uniform3f(guessP.u('uCol'), 1.0, 0.96, 0.88);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 6. Primary grain spark & secondary bead
      spark.draw(gl, { res, unit, time: reduced ? 0 : time, size: 130, intensity: 0.90 });
      bead.draw(gl, { res, unit, time: reduced ? 0 : time, size: 65 });

      glow.finish({
        exposure: 1.0, bloom: 0.58, halation: 0.35,
        rays: 0, grain: (reduced || still) ? 0 : 0.035, time
      });
    }
  });
}
