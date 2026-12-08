// Guidance: Two windows.
// Ported from sketches/divine/diffusion/guidance.html (codex tag: exact).
import { FS_VS, createGL, head, prog, tex2D, target, bindTex, bindVAO, drawFS, mulberry, gaussianPairs, clamp01, smoothstep } from '../../divine/kit/gl.js';
import { createGlow } from '../../divine/kit/glow.js';
import { createSky } from '../../divine/kit/sky.js';
import { MOTE_LIB, MOTE_FS, fluxFor, setMoteUniforms } from '../../divine/kit/motes.js';
import { createAtlas } from '../../divine/kit/atlas.js';
import { createSpark, createBead } from '../../divine/kit/spark.js';
import { createCaptions } from '../../divine/kit/captions.js';
import { createLens, LENS_GLSL } from '../../divine/kit/lens.js';
import { runScene } from '../../divine/kit/page.js';

/** @param {import('../../divine/host').DivineHost} host */
export function mount(host) {
  const { gl, canvas, coarse, reduced, maxPoint, params } = createGL(host.canvas, {}, host.scope);
  host.canvasAttrs({ role: 'slider', 'aria-label': 'Focus. Lift the spark to bring the picture out of the static. [ and ] change the guidance strength; C swaps the prompt.', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' });
  const SIDE = coarse ? 192 : 256, N = SIDE * SIDE, S = 48, S0 = 0.019;

  function buildRoseComps() {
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

  function buildCrescentComps() {
    const P = [], sp = 0.036, dy = sp * Math.sqrt(3) / 2;
    const maxR = 0.62, rows = Math.ceil(maxR / dy) + 1, cols = Math.ceil(maxR / sp) + 1;
    for (let row = -rows; row <= rows; row++) {
      const y = row * dy, xOff = (Math.abs(row) % 2) ? 0.5 * sp : 0;
      for (let col = -cols; col <= cols; col++) {
        const x = col * sp + xOff;
        if (x * x + y * y <= 0.62 * 0.62 && (x - 0.26) * (x - 0.26) + (y - 0.12) * (y - 0.12) >= 0.52 * 0.52) P.push([x, y, 1]);
      }
    }
    return P;
  }

  const roseComps = buildRoseComps();
  const crescentComps = buildCrescentComps();
  const dustShared = roseComps.filter(c => Math.hypot(c[0], c[1]) > 1.03);
  const K = roseComps.length + crescentComps.length + dustShared.length;
  const TEX_W = Math.max(2048, 1 << Math.ceil(Math.log2(K)));

  let sumRose = 0; roseComps.forEach(c => sumRose += c[2]);
  let sumCres = 0; crescentComps.forEach(c => sumCres += c[2]);
  let sumDust = 0; dustShared.forEach(c => sumDust += c[2]);

  const compData = new Float32Array(TEX_W * 4);
  roseComps.forEach((c, i) => {
    compData[i * 4] = c[0];
    compData[i * 4 + 1] = c[1];
    compData[i * 4 + 2] = Math.log(0.5 * c[2] / sumRose);
    compData[i * 4 + 3] = 0.0;
  });
  crescentComps.forEach((c, i) => {
    const idx = roseComps.length + i;
    compData[idx * 4] = c[0];
    compData[idx * 4 + 1] = c[1];
    compData[idx * 4 + 2] = Math.log(0.5 * c[2] * 0.87 / sumCres);
    compData[idx * 4 + 3] = 1.0;
  });
  dustShared.forEach((c, i) => {
    const idx = roseComps.length + crescentComps.length + i;
    compData[idx * 4] = c[0];
    compData[idx * 4 + 1] = c[1];
    compData[idx * 4 + 2] = Math.log(0.5 * c[2] * 0.13 / sumDust);
    compData[idx * 4 + 3] = 2.0;
  });
  const compsTex = tex2D(gl, TEX_W, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, compData, false);

  const LMIN = -6.5, LMAX = 9.0;
  const tOfL = l => { const L = Math.log(1 + Math.exp(-l)); return (-0.1 + Math.sqrt(0.01 + 4 * 9.95 * L)) / (2 * 9.95); };
  const T = Array.from({ length: S }, (_, i) => tOfL(LMIN + (LMAX - LMIN) * i / (S - 1)));
  const wOfQ = q => -1 + 8 * q * q;

  const spark = createSpark(canvas);
  const bead = createBead(canvas, {
    init: 0.354,
    onUp(q) {
      syncBeadAria(q);
      triggerResolve(q, activePic);
    }
  });
  // A hidden range for screen readers and keyboard users (the bead's twin).
  const beadAria = document.createElement('input');
  Object.assign(beadAria, { type: 'range', min: '0', max: '100', step: '1', value: '35', className: 'sr-only' });
  beadAria.setAttribute('aria-label', 'Guidance strength');
  host.overlay.appendChild(beadAria);
  function syncBeadAria(q) {
    const val = String(Math.round(clamp01(q) * 100));
    if (beadAria.value !== val) beadAria.value = val;
    beadAria.setAttribute('aria-valuetext', `w = ${wOfQ(q).toFixed(2)}`);
  }
  syncBeadAria(bead.p);

  let activePic = 0; // 0 = rose, 1 = crescent moon
  let solvedQ = bead.p;
  let solvedTarget = activePic;

  const atlas = createAtlas(gl, {
    side: SIDE, slices: S, times: T, sub: 3,
    init: gaussianPairs(N, 20261206),
    uniforms: { uComps: compsTex, uK: K, uS0: S0, uGuidance: wOfQ(solvedQ), uTarget: solvedTarget },
    driftGLSL: `
uniform sampler2D uComps; uniform int uK, uTarget; uniform float uS0, uGuidance;
float alpha(float t){ return exp(-0.5*(0.1*t+9.95*t*t)); }
float beta(float t){ return 0.1+19.9*t; }
vec2 drift(vec2 x, float t){
  float a=alpha(t); float v=a*a*uS0*uS0+(1.-a*a); float inv2v=0.5/v;
  float mxU=0., ZU=0.; vec2 accU=vec2(0.); bool hasU=false;
  float mxC=0., ZC=0.; vec2 accC=vec2(0.); bool hasC=false;
  for(int k=0;k<uK;k++){
    vec4 c=texelFetch(uComps,ivec2(k,0),0);
    vec2 mu=a*c.xy; vec2 d=x-mu;
    float lg=-dot(d,d)*inv2v+c.z;
    if(!hasU){ mxU=lg; ZU=1.; accU=mu-x; hasU=true; }
    else if(lg>mxU){ float sc=exp(mxU-lg); ZU=ZU*sc+1.; accU=accU*sc+(mu-x); mxU=lg; }
    else { float e=exp(lg-mxU); ZU+=e; accU+=e*(mu-x); }
    bool inTgt=(uTarget==0)?(c.w<0.5):(c.w>=0.5);
    if(inTgt){
      if(!hasC){ mxC=lg; ZC=1.; accC=mu-x; hasC=true; }
      else if(lg>mxC){ float sc=exp(mxC-lg); ZC=ZC*sc+1.; accC=accC*sc+(mu-x); mxC=lg; }
      else { float e=exp(lg-mxC); ZC+=e; accC+=e*(mu-x); }
    }
  }
  vec2 sU=accU/(ZU*v);
  vec2 sC=accC/(ZC*v);
  vec2 sG=(1.+uGuidance)*sC-uGuidance*sU;
  return -0.5*beta(t)*(x+sG);
}`
  });

  const classTargets = [
    target(gl, SIDE, SIDE, { ifmt: gl.RGBA8, fmt: gl.RGBA, type: gl.UNSIGNED_BYTE, linear: false }),
    target(gl, SIDE, SIDE, { ifmt: gl.RGBA8, fmt: gl.RGBA, type: gl.UNSIGNED_BYTE, linear: false })
  ];
  const snapTarget = target(gl, SIDE, SIDE, { ifmt: gl.RGBA32F, fmt: gl.RGBA, type: gl.FLOAT, linear: false });

  const classP = prog(gl, FS_VS, head() + `in vec2 vUv;
uniform sampler2DArray uAtlas; uniform sampler2D uComps; uniform int uK, uSlices, uTarget; uniform float uS0, uGuidance;
out vec4 o;
void main(){
  if(uGuidance>=-0.05){
    o=vec4(float(uTarget),0.,0.,1.);
    return;
  }
  ivec2 c=ivec2(gl_FragCoord.xy);
  vec2 fin=texelFetch(uAtlas,ivec3(c,uSlices-1),0).rg;
  float inv2v=0.5/(uS0*uS0);
  float mxR=0., sumR=0.; bool hasR=false;
  float mxM=0., sumM=0.; bool hasM=false;
  for(int k=0;k<uK;k++){
    vec4 cp=texelFetch(uComps,ivec2(k,0),0);
    if(cp.w>1.5) continue;
    vec2 d=fin-cp.xy;
    float lg=-dot(d,d)*inv2v+cp.z;
    if(cp.w<0.5){
      if(!hasR){ mxR=lg; sumR=1.; hasR=true; }
      else if(lg>mxR){ sumR=sumR*exp(mxR-lg)+1.; mxR=lg; }
      else { sumR+=exp(lg-mxR); }
    } else {
      if(!hasM){ mxM=lg; sumM=1.; hasM=true; }
      else if(lg>mxM){ sumM=sumM*exp(mxM-lg)+1.; mxM=lg; }
      else { sumM+=exp(lg-mxM); }
    }
  }
  float wtT=max(1e-4, 1.+0.5*uGuidance);
  float wtO=max(1e-4, -0.5*uGuidance);
  float wR=(uTarget==0)?wtT:wtO;
  float wM=(uTarget==1)?wtT:wtO;
  float logR=mxR+log(max(sumR,1e-30))+log(wR);
  float logM=mxM+log(max(sumM,1e-30))+log(wM);
  o=vec4(logM>logR?1.0:0.0,0.,0.,1.);
}`);

  const snapP = prog(gl, FS_VS, head() + atlas.glsl + `in vec2 vUv; uniform float uSlice; out vec4 o;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  int id=c.y*uW+c.x;
  o=vec4(atlasPos(id,uSlice),atlasSlice(id,uSlices-1));
}`);

  let dispClassIdx = 0;
  let classVer = -1;
  let hasSolvedOnce = false;
  let resolving = false;
  let showingSnap = false;
  let snapPVal = 0;
  let snapClassIdx = 0;

  function runClassify() {
    const writeIdx = hasSolvedOnce ? (1 - dispClassIdx) : 0;
    const dst = classTargets[writeIdx];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
    gl.viewport(0, 0, SIDE, SIDE);
    gl.disable(gl.BLEND);
    gl.useProgram(classP);
    bindTex(gl, 0, atlas.tex, gl.TEXTURE_2D_ARRAY);
    gl.uniform1i(classP.u('uAtlas'), 0);
    bindTex(gl, 1, compsTex, gl.TEXTURE_2D);
    gl.uniform1i(classP.u('uComps'), 1);
    gl.uniform1i(classP.u('uK'), K);
    gl.uniform1i(classP.u('uSlices'), atlas.slices);
    gl.uniform1i(classP.u('uTarget'), solvedTarget);
    gl.uniform1f(classP.u('uS0'), S0);
    gl.uniform1f(classP.u('uGuidance'), wOfQ(solvedQ));
    drawFS(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    dispClassIdx = writeIdx;
    classVer = atlas.version;
    hasSolvedOnce = true;
  }

  function captureSnapshot(pe) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, snapTarget.f);
    gl.viewport(0, 0, SIDE, SIDE);
    gl.disable(gl.BLEND);
    gl.useProgram(snapP);
    atlas.bind(snapP, 0);
    gl.uniform1f(snapP.u('uSlice'), pe * (S - 1));
    drawFS(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    snapPVal = pe;
    snapClassIdx = dispClassIdx;
    showingSnap = true;
  }

  function triggerResolve(nextQ = bead.p, nextTarget = activePic) {
    const q = clamp01(nextQ);
    const tgt = nextTarget ? 1 : 0;
    if (Math.abs(q - solvedQ) < 1e-4 && tgt === solvedTarget) return;
    if (hasSolvedOnce && !showingSnap) {
      captureSnapshot(spark.p);
    }
    solvedQ = q;
    solvedTarget = tgt;
    resolving = true;
    atlas.resolve({ uGuidance: wOfQ(q), uTarget: tgt });
  }

  let swapBannerUntil = 0;
  function swapTarget() {
    activePic = activePic ? 0 : 1;
    if (activePic === 1) swapBannerUntil = performance.now() + 5500;
    else swapBannerUntil = 0;
    triggerResolve(bead.pT, activePic);
  }

  let keyTimer = 0;
  function scheduleBeadResolve() {
    host.scope.clearTimeout(keyTimer);
    keyTimer = host.scope.timeout(() => triggerResolve(bead.pT, activePic), 140);
  }

  host.scope.on(beadAria, 'input', () => {
    const q = clamp01(+beadAria.value / 100);
    bead.set(q);
    syncBeadAria(q);
    triggerResolve(q, activePic);
  });

  let tapInfo = null;
  host.scope.on(canvas, 'pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    const lx = e.clientX - r.left, ly = e.clientY - r.top;
    const sx = spark.x * r.width, sy = spark.y * r.height;
    const bx = bead.x * r.width, by = bead.y * r.height;
    const far = Math.hypot(lx - sx, ly - sy) > 64 && Math.hypot(lx - bx, ly - by) > 64;
    tapInfo = { x: lx, y: ly, t: performance.now(), far, prevSparkPT: spark.pT, prevBeadPT: bead.pT };
  }, { capture: true });

  host.scope.on(canvas, 'pointerup', e => {
    if (!tapInfo) return;
    const r = canvas.getBoundingClientRect();
    const lx = e.clientX - r.left, ly = e.clientY - r.top;
    const moved = Math.hypot(lx - tapInfo.x, ly - tapInfo.y);
    const dt = performance.now() - tapInfo.t;
    const info = tapInfo;
    tapInfo = null;
    if (info.far && moved < 7 && dt < 350) {
      spark.set(info.prevSparkPT);
      bead.set(info.prevBeadPT);
      syncBeadAria(info.prevBeadPT);
      swapTarget();
    }
  }, { capture: true });

  host.scope.on(canvas, 'pointercancel', () => { tapInfo = null; });

  host.onKey(e => {
    if (e.key === 'c' || e.key === 'C') {
      e.preventDefault();
      swapTarget();
      return;
    }
    if (e.key === '[' || e.key === ']') {
      if (e.target !== canvas) {
        e.preventDefault();
        bead.pT = clamp01(bead.pT + (e.key === ']' ? 0.04 : -0.04));
      }
      syncBeadAria(bead.pT);
      scheduleBeadResolve();
    } else if (e.key === '{' || e.key === '}' || (e.shiftKey && (e.code === 'BracketLeft' || e.code === 'BracketRight'))) {
      e.preventDefault();
      const dir = (e.key === '}' || e.code === 'BracketRight') ? 1 : -1;
      bead.pT = clamp01(bead.pT + dir * 0.15);
      syncBeadAria(bead.pT);
      scheduleBeadResolve();
    }
  });

  const glow = createGlow(gl, { coarse });
  const sky = createSky(gl);
  const lens = createLens(canvas, { reduced });
  const say = createCaptions(host.caption, {
    start: 'Two pictures share one sky.',
    none: 'Ask for nothing, and the static makes either.',
    rose: 'Ask for the rose, and you get roses, in all their variety.',
    push: 'Push harder, and every grain crowds into the most rose-like places. Sharper, and less varied.',
    moon: 'Ask for the moon instead.'
  });

  const moteP = prog(gl, head() + MOTE_LIB + LENS_GLSL + atlas.glsl + `
uniform float uSlice, uP, uTime, uScale, uDrift, uUseSnap;
uniform vec2 uPar;
uniform sampler2D uClassTex, uSnapTex;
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
  ivec2 cid=ivec2(id%uW,id/uW);
  vec2 pos, fin;
  if(uUseSnap>0.5){
    vec4 sn=texelFetch(uSnapTex,cid,0);
    pos=sn.rg; fin=sn.ba;
  } else {
    pos=atlasPos(id,uSlice);
    fin=atlasSlice(id,uSlices-1);
  }
  float isMoon=texelFetch(uClassTex,cid,0).r;
  float h1=rnd(id,0),h2=rnd(id,1),h3=rnd(id,2),h4=rnd(id,3),h5=rnd(id,4);
  float z=h1*2.-1.;
  float foc=smoothstep(.50+.07*h3,.93+.04*h3,uP);
  pos+=uDrift*(1.-foc)*.03*vec2(sin(uTime*.23+h4*6.283),cos(uTime*.19+h2*6.283));
  vec2 px=lens(pos,z,foc,uScale,uPar,uUnit);
  bool dust=length(fin)>1.03;
  float rF=9.+24.*h2*h2+16.*abs(z), rS=dust?(1.5+1.7*h5):(1.4+2.4*h5*h5);
  vec3 fogc=mix(vec3(.11,.14,.42),vec3(.36,.17,.55),h4);
  fogc=mix(fogc,vec3(.08,.36,.52),step(.93,h5)*.8);
  float mg=smoothstep(.62,.95,uP+.10*(h3-.5));
  float tw=1.+.18*foc*sin(uTime*2.7+h1*60.);
  vec3 finalCol=mix(glass(fin),vec3(.78,.86,1.),isMoon)*(dust?.45:1.);
  vec3 col=mix(fogc,finalCol,mg)*(.85+.3*h1)*tw;
  mote(px,foc,rF,rS,col);
}`, MOTE_FS);

  const beadP = prog(gl, head() + `uniform vec2 uCenter, uRes; uniform float uHalf; out vec2 vQ;
void main(){
  vec2 q=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.;
  vQ=q;
  gl_Position=vec4(((uCenter+q*uHalf)/uRes)*2.-1.,0.,1.);
}`, head() + `in vec2 vQ; uniform float uI, uStretch, uTime; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 q=vQ, qs=vec2(q.x, q.y/(1.+uStretch));
  float r=length(qs), core=exp(-r*r*1100.)*9., halo=.42/(1.+r*r*260.)+.055*exp(-r*r*18.);
  float star=exp(-abs(q.x)*60.)*exp(-abs(q.y)*5.)+exp(-abs(q.y)*60.)*exp(-abs(q.x)*5.);
  float env=(1.-smoothstep(.70,1.,max(abs(q.x),abs(q.y))))*(.93+.07*sin(uTime*2.3));
  vec3 hdr=vec3(1.,.87,.62)*(core+halo+star*.55)*uI*env;
  vec3 ac=max(aces(hdr),vec3(0.));
  vec3 srgb=(ac.r+ac.g+ac.b>1e-5)?pow(ac,vec3(1./2.2)):vec3(0.);
  o=vec4(srgb,1.);
}`);

  // Lesson beats, one per step in src/content/curriculum/lessons/diffusion.ts:
  // p is the spark (focus), q the bead (w = -1 + 8 q^2), pic 0 rose / 1 moon.
  const BEATS = [
    { p: 1, q: 0, pic: 0 },
    { p: 1, q: 0.354, pic: 0 },
    { p: 1, q: 0.707, pic: 0 },
    { p: 1, q: 1, pic: 0 },
    { p: 1, q: 0.354, pic: 1 },
  ];
  let beat = 0, firstBeat = true;
  host.onStep(i => {
    beat = Math.max(0, Math.min(BEATS.length - 1, i));
    const b = BEATS[beat];
    // On load at the first step the reader lifts the spark; only the bead is placed.
    const first = firstBeat;
    firstBeat = false;
    if (first && params.has('q')) return;
    if (!(first && i === 0)) { if (reduced) spark.set(b.p); else spark.pT = b.p; }
    bead.set(b.q);
    syncBeadAria(b.q);
    if (b.pic !== activePic) swapTarget(); else triggerResolve(b.q, activePic);
  });

  let reportKey = '';
  function reportBeat(pe, wCur) {
    const b = BEATS[beat], wB = wOfQ(b.q), solved = atlas.done && !resolving;
    const met = solved && pe > 0.94 && activePic === b.pic && Math.abs(wCur - wB) < (beat === 0 ? 0.1 : 0.35);
    const notes = [`Prompt: ${activePic ? 'the moon' : 'the rose'}`, `Guidance w = ${wCur.toFixed(1)}`, `Focus ${Math.round(pe * 100)}%`];
    const key = met + notes.join();
    if (key === reportKey) return;
    reportKey = key;
    host.report({ met, notes });
    const what = pe < 0.5 ? 'The picture is still static.'
      : wCur <= -0.9 ? 'Both pictures form, grains split between them.'
      : wCur < 0.5 ? `Only the ${activePic ? 'moon' : 'rose'} forms, with its full spread.`
      : `The ${activePic ? 'moon' : 'rose'} tightens into a few bright knots: sharper and less varied.`;
    host.describe(`Guidance strength w ${wCur.toFixed(1)}, prompt ${activePic ? 'moon' : 'rose'}, focus ${Math.round(pe * 100)} percent. ${what}`);
  }

  const sketch = runScene(host, {
    spark,
    spark2: bead,
    set2(q) {
      syncBeadAria(q);
      triggerResolve(q, activePic);
    },
    ready: () => atlas.done && classVer === atlas.version,
    extra: {
      K, K_rose: roseComps.length, K_crescent: crescentComps.length, N,
      swapTarget
    },
    frame({ now, dt, time, still }) {
      atlas.step(2);
      if (atlas.done && classVer !== atlas.version) {
        runClassify();
        resolving = false;
        showingSnap = false;
      }

      const q = bead.step(dt, { now, reduced, still });
      if (!bead.dragging) syncBeadAria(q);

      let sparkLim = 1;
      if (!hasSolvedOnce) {
        sparkLim = atlas.lim;
      } else if (resolving) {
        if (showingSnap) {
          const curTargetSlice = Math.min(S - 1, Math.ceil(spark.p * (S - 1)) + 2);
          if (spark.p <= 0.50 && atlas.ready >= curTargetSlice) {
            showingSnap = false;
          }
          sparkLim = 1;
        } else {
          sparkLim = Math.min(atlas.lim, 0.50);
        }
      }

      const pe = spark.step(dt, { lim: sparkLim, now, reduced, still });
      const dispP = showingSnap ? snapPVal : pe;
      const wCur = wOfQ(solvedQ);
      reportBeat(pe, wCur);

      const par = lens.step(dt);
      const { res, scale, unit } = glow.begin();
      const mTime = (reduced || still) ? 0 : time;

      if (now < swapBannerUntil && activePic === 1) {
        say('moon');
      } else if (dispP < 0.35) {
        say(time > 0.8 ? 'start' : '');
      } else if (dispP > 0.94) {
        if (wCur <= -0.9) say('none');
        else if (Math.abs(wCur) < 0.1 && activePic === 0) say('rose');
        else if (wCur >= 3 && activePic === 0) say('push');
        else say('');
      } else {
        say('');
      }

      sky.draw({ p: dispP, time: mTime, unit, res });

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(moteP);
      atlas.bind(moteP, 0);
      const clsTex = showingSnap ? classTargets[snapClassIdx].t : classTargets[dispClassIdx].t;
      bindTex(gl, 1, clsTex, gl.TEXTURE_2D);
      gl.uniform1i(moteP.u('uClassTex'), 1);
      bindTex(gl, 2, snapTarget.t, gl.TEXTURE_2D);
      gl.uniform1i(moteP.u('uSnapTex'), 2);
      setMoteUniforms(gl, moteP, { res, unit, maxPoint, flux: fluxFor(dispP) });
      gl.uniform1f(moteP.u('uSlice'), dispP * (S - 1));
      gl.uniform1f(moteP.u('uP'), dispP);
      gl.uniform1f(moteP.u('uTime'), mTime);
      gl.uniform1f(moteP.u('uScale'), scale);
      gl.uniform1f(moteP.u('uDrift'), (still || reduced) ? 0 : 1);
      gl.uniform1f(moteP.u('uUseSnap'), showingSnap ? 1 : 0);
      gl.uniform2f(moteP.u('uPar'), par[0], par[1]);
      gl.drawArrays(gl.POINTS, 0, N);

      spark.draw(gl, { res, unit, time: mTime, dim: atlas.ready > 2 || showingSnap ? 1 : 0.35 });

      const foc = smoothstep(.5, .95, dispP);
      const hasMoon = solvedTarget === 1 || wCur < -0.1;
      const highW = Math.max(0, wCur - 0.2);
      const rayGain = hasMoon ? 0.25 : 0.72 / (1 + 0.36 * highW);
      const rayLen = hasMoon ? 0.72 : (highW > 0.5 ? 0.70 : 0.80);
      glow.finish({
        exposure: 1.0, bloom: .56 + .26 * foc, halation: .35,
        rays: .04 + rayGain * foc * foc, raysLength: rayLen,
        grain: (reduced || still) ? 0 : .035, time
      });

      bindVAO(gl);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      gl.useProgram(beadP);
      gl.uniform2f(beadP.u('uCenter'), bead.x * res[0], (1 - bead.y) * res[1]);
      gl.uniform2f(beadP.u('uRes'), res[0], res[1]);
      gl.uniform1f(beadP.u('uHalf'), 64 * unit);
      gl.uniform1f(beadP.u('uI'), 0.5 * (bead.dragging ? 1.25 : 1));
      gl.uniform1f(beadP.u('uStretch'), Math.min(1.8, Math.abs(bead.v) * 0.55));
      gl.uniform1f(beadP.u('uTime'), mTime);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  });

  Object.defineProperties(sketch, {
    w: { get: () => wOfQ(bead.p), enumerable: true },
    target: { get: () => activePic ? 'moon' : 'rose', enumerable: true }
  });
}
