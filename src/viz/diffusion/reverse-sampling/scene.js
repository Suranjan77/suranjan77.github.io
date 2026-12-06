// Reverse sampling: Refocus, and the count of steps.
// Ported from sketches/divine/diffusion/reverse-sampling.html (codex tag: exact).
import { createGL, head, prog, tex2D, bindVAO, mulberry, gaussianPairs, clamp01, smoothstep } from '../../divine/kit/gl.js';
import { createGlow } from '../../divine/kit/glow.js';
import { createSky } from '../../divine/kit/sky.js';
import { MOTE_LIB, MOTE_FS, fluxFor, setMoteUniforms } from '../../divine/kit/motes.js';
import { createAtlas } from '../../divine/kit/atlas.js';
import { createThreads } from '../../divine/kit/threads.js';
import { createSpark, createBead } from '../../divine/kit/spark.js';
import { createCaptions } from '../../divine/kit/captions.js';
import { createLens, LENS_GLSL } from '../../divine/kit/lens.js';
import { runScene } from '../../divine/kit/page.js';

const STEPS = [1, 2, 3, 5, 8, 13, 21, 34, Infinity];
const LMIN = -6.5, LMAX = 9.0, S0 = 0.019;

function buildComps() {
  const P = [], sp = 0.036;
  const ring = (cx, cy, r, w) => {
    const n = Math.max(6, Math.round(2 * Math.PI * r / sp));
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a), w]); }
  };
  const disc = (cx, cy, R, w) => {
    P.push([cx, cy, w]);
    for (let r = sp; r <= R + 1e-6; r += sp) {
      const n = Math.max(5, Math.round(2 * Math.PI * r / sp));
      for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a), w]); }
    }
  };
  ring(0, 0, 0.955, 0.6);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; disc(0.80 * Math.cos(a), 0.80 * Math.sin(a), 0.05, 1); }
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6, c = Math.cos(a), s = Math.sin(a), r0 = 0.34, r1 = 0.645;
    for (let u = r0 + 0.02; u <= r1 - 0.02 + 1e-6; u += sp) {
      const h = 0.098 * Math.sin(Math.PI * (u - r0) / (r1 - r0));
      for (let v = -h; v <= h + 1e-6; v += sp) P.push([u * c - v * s, u * s + v * c, 1]);
    }
  }
  ring(0, 0, 0.235, 0.7);
  disc(0, 0, 0.10, 2.0);
  let tot = 0; P.forEach(c => tot += c[2]);
  const dn = 300, dw = 0.10 * tot / (0.90 * dn), dr = mulberry(77);
  for (let i = 0; i < dn; i++) {
    const a = dr() * 2 * Math.PI, r = Math.sqrt(0.02 + dr() * 3.3);
    P.push([r * Math.cos(a), r * Math.sin(a), dw]);
  }
  return P;
}

const tOfL = l => {
  const L = Math.log(1 + Math.exp(-l));
  return (-0.1 + Math.sqrt(0.01 + 4 * 9.95 * L)) / (2 * 9.95);
};
const timesFor = S => Array.from({ length: S }, (_, i) => tOfL(LMIN + (LMAX - LMIN) * i / (S - 1)));
const notchOf = q => Math.round(clamp01(q) * (STEPS.length - 1));
const cfgFor = (notch, ddpmOn) => {
  const n = STEPS[notch];
  const ode = n === Infinity && !ddpmOn;
  const effN = n === Infinity ? (ddpmOn ? 34 : Infinity) : n;
  const slices = ode ? 48 : effN + 1;
  return { notch, n, effN, ode, ddpm: ddpmOn, slices };
};

/**
 * Lesson beats, one per step in src/content/curriculum/lessons/diffusion.ts:
 * p is the spark (focus), notch the bead (number of steps), ddpm the sampler.
 */
const BEATS = [
  { p: 0, notch: 8, ddpm: false },
  { p: 1, notch: 8, ddpm: false },
  { p: 1, notch: 0, ddpm: false },
  { p: 1, notch: 4, ddpm: false },
  { p: 1, notch: 8, ddpm: true },
];

/** @param {import('../../divine/host').DivineHost} host */
export function mount(host) {
  const { gl, canvas, coarse, reduced, still, params, maxPoint } = createGL(host.canvas, {}, host.scope);
  host.canvasAttrs({ role: 'slider', 'aria-label': 'Focus. Lift the spark to bring the picture out of the static. [ and ] change the number of sampling steps; D toggles fresh noise.', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' });
  const SIDE = coarse ? 192 : 256, N = SIDE * SIDE;

  const comps = buildComps(), K = comps.length;
  const compData = new Float32Array(1024 * 4);
  comps.forEach((c, i) => { compData[i * 4] = c[0]; compData[i * 4 + 1] = c[1]; compData[i * 4 + 2] = Math.log(c[2]); });
  const compsTex = tex2D(gl, 1024, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, compData, false);

  const rawQ = params.has('q') ? +params.get('q') : 1;
  const initQ = clamp01(Number.isFinite(rawQ) ? rawQ : 1);
  const initDdpm = params.has('ddpm') && params.get('ddpm') !== '0';
  let cfg = cfgFor(notchOf(initQ), initDdpm);

  const atlas = createAtlas(gl, {
    side: SIDE, slices: cfg.slices, maxSlices: 48, times: timesFor(cfg.slices), sub: 3,
    init: gaussianPairs(N, 20261206),
    uniforms: { uComps: compsTex, uK: K, uS0: S0, uMode: cfg.ode ? 0 : 1, uEta: cfg.ddpm ? 1 : 0 },
    stepGLSL: `
uniform sampler2D uComps;
uniform int uK, uMode;
uniform float uS0, uEta;

float alpha(float t){ return exp(-0.5*(0.1*t+9.95*t*t)); }
float beta(float t){ return 0.1+19.9*t; }

vec2 evalScore(vec2 x, float a){
  float v=a*a*uS0*uS0+(1.-a*a), inv2v=0.5/v, mx=-1e30, Z=0.;
  vec2 acc=vec2(0.);
  for(int k=0;k<uK;k++){
    vec4 c=texelFetch(uComps,ivec2(k,0),0);
    vec2 mu=a*c.xy, d=x-mu;
    float lg=-dot(d,d)*inv2v+c.z;
    if(lg>mx){ float sc=exp(mx-lg); Z*=sc; acc*=sc; mx=lg; }
    float e=exp(lg-mx); Z+=e; acc+=e*(mu-x);
  }
  return acc/(Z*v);
}

vec2 drift(vec2 x, float t){
  return -0.5*beta(t)*(x+evalScore(x,alpha(t)));
}

vec2 gaussStep(int id, int slice){
  uint seed=pcg(uint(id))^(uint(slice)*2654435761u);
  float u1=max(1e-6,float(pcg(seed))/4294967295.);
  float u2=float(pcg(seed+1u))/4294967295.;
  float r=sqrt(-2.*log(u1)), th=6.2831853*u2;
  return r*vec2(cos(th),sin(th));
}

vec2 step(vec2 x, float t0, float t1, int id, int slice){
  if(uMode==0){
    float t=t0, h=(t1-t0)/float(uSub);
    for(int s=0;s<uSub;s++){
      vec2 k1=drift(x,t), k2=drift(x+h*k1,t+h);
      x+=.5*h*(k1+k2); t+=h;
    }
    return x;
  }
  float a=alpha(t0), a2=a*a, s2=max(0.,1.-a2), s=sqrt(s2);
  float a1=alpha(t1), a1_2=a1*a1, s1_2=max(0.,1.-a1_2), s1=sqrt(s1_2);
  vec2 sc=evalScore(x,a);
  vec2 x0hat=(x+s2*sc)/a, ehat=-s*sc;
  if(uEta<=0.) return a1*x0hat+s1*ehat;
  float sig2=(s1_2/max(s2,1e-12))*max(0.,1.-a2/max(a1_2,1e-12));
  float sig=uEta*sqrt(sig2), ce=sqrt(max(0.,s1_2-sig*sig));
  return a1*x0hat+ce*ehat+sig*gaussStep(id,slice);
}`
  });

  if (!cfg.ode || reduced || still) atlas.step(cfg.slices);

  const glow = createGlow(gl, { coarse });
  const sky = createSky(gl);
  const threadsSmooth = createThreads(gl, atlas, { subd: 3, linear: false });
  const threadsLin = createThreads(gl, atlas, { subd: 3, linear: true });
  const spark = createSpark(canvas);
  const lens = createLens(canvas, { reduced });

  let hasChangedSteps = cfg.n !== Infinity;
  let flowUntil = 0, ddpmUntil = 0, ddpmShown = cfg.ddpm;
  let threadsA = 0, rmsVer = -1, finalRms = 0.67;

  // A hidden range for screen readers and keyboard users (the bead's twin).
  const beadAria = document.createElement('input');
  Object.assign(beadAria, { type: 'range', min: '0', max: '8', step: '1', value: '8', className: 'sr-only' });
  beadAria.setAttribute('aria-label', 'Sampling step count');
  host.overlay.appendChild(beadAria);
  const syncAria = () => {
    const n = STEPS[cfg.notch];
    beadAria.value = String(cfg.notch);
    beadAria.setAttribute('aria-valuetext', n === Infinity ? 'infinity' : String(n));
  };
  syncAria();

  function applyConfig(qVal, ddpmVal, { instant = false } = {}) {
    const next = cfgFor(notchOf(qVal), ddpmVal);
    if (next.effN === cfg.effN && next.ode === cfg.ode && next.ddpm === cfg.ddpm) {
      cfg.notch = next.notch;
      syncAria();
      return;
    }
    const prevN = cfg.n;
    cfg = next;
    syncAria();
    threadsSmooth.clear();
    threadsLin.clear();
    threadsA = 0;
    if (cfg.n === Infinity && prevN !== Infinity && hasChangedSteps) flowUntil = performance.now() + 4500;
    else if (cfg.n !== Infinity) flowUntil = 0;
    atlas.resolve(
      { uMode: cfg.ode ? 0 : 1, uEta: cfg.ddpm ? 1 : 0 },
      { times: timesFor(cfg.slices), sub: 3, instant: instant || !cfg.ode || reduced || still }
    );
  }

  const bead = createBead(canvas, {
    init: initQ,
    keys: ['__handled0__', '__handled1__'],
    onUp() {
      const idx = notchOf(bead.pT);
      const q = idx / (STEPS.length - 1);
      bead.pT = q;
      if (reduced || still) bead.set(q);
      if (idx < STEPS.length - 1) hasChangedSteps = true;
      applyConfig(q, cfg.ddpm);
    }
  });

  const say = createCaptions(host.caption, {
    a: 'Before a picture, there is only static.',
    b: 'Look closely. Every grain is already on its way somewhere.',
    c: 'Nothing was added. The static was always heading here.',
    d: 'Touch the light. Follow any grain home.',
    few: 'Too few steps, and every grain lands on the average of where it might go.',
    mid: 'A few more steps, and the panes come back.',
    flow: 'Follow the flow closely, and every grain finds its pane.',
    ddpm: 'Fresh noise at every step: the grains wander, and still arrive.'
  });

  host.scope.on(beadAria, 'input', () => {
    const idx = Math.max(0, Math.min(STEPS.length - 1, Math.round(+beadAria.value || 0)));
    const q = idx / (STEPS.length - 1);
    bead.set(q);
    if (idx < STEPS.length - 1) hasChangedSteps = true;
    applyConfig(q, cfg.ddpm);
  });

  const setDdpm = (nextDdpm) => {
    if (nextDdpm === cfg.ddpm) return;
    if (nextDdpm && !ddpmShown) { ddpmShown = true; ddpmUntil = performance.now() + 5000; }
    else if (!nextDdpm) { ddpmUntil = 0; }
    applyConfig(bead.pT, nextDdpm);
  };

  host.onKey(e => {
    const k = e.key;
    if (k === 'd' || k === 'D') {
      if (e.repeat) return;
      e.preventDefault();
      setDdpm(!cfg.ddpm);
      return;
    }
    if (k === '[' || k === ']' || k === '{' || k === '}' || e.code === 'BracketLeft' || e.code === 'BracketRight') {
      e.preventDefault();
      const dir = (k === ']' || k === '}' || e.code === 'BracketRight') ? 1 : -1;
      const jump = e.shiftKey ? 2 : 1;
      const idx = Math.max(0, Math.min(STEPS.length - 1, cfg.notch + dir * jump));
      const q = idx / (STEPS.length - 1);
      bead.pT = q;
      if (reduced || still) bead.set(q);
      if (idx < STEPS.length - 1) hasChangedSteps = true;
      applyConfig(q, cfg.ddpm);
    }
  });

  // Lesson steps drive the spark, the bead and the sampler to each beat; the
  // reader can still drag either light at any time.
  let beat = 0, firstBeat = true;
  host.onStep(i => {
    beat = Math.max(0, Math.min(BEATS.length - 1, i));
    const b = BEATS[beat];
    // On load with no ?step, keep whatever ?p / ?q asked for.
    if (firstBeat) { firstBeat = false; if (i === 0 && (params.has('p') || params.has('q'))) return; }
    const q = b.notch / (STEPS.length - 1);
    if (reduced || still) { spark.set(b.p); bead.set(q); } else { spark.pT = b.p; bead.pT = q; }
    if (b.notch < STEPS.length - 1) hasChangedSteps = true;
    if (b.ddpm !== cfg.ddpm) setDdpm(b.ddpm); else applyConfig(q, cfg.ddpm);
  });

  const moteP = prog(gl, head() + MOTE_LIB + LENS_GLSL + atlas.glsl + `
uniform float uSlice, uP, uTime, uScale, uDrift, uLinear, uCompact;
uniform vec2 uPar;
vec3 glass(vec2 q){
  float r=length(q), th=atan(q.y,q.x), kk=floor(th/0.5235988+.5), par=mod(kk,2.);
  vec3 ruby=vec3(.95,.03,.10), sap=vec3(.04,.16,1.), gold=vec3(1.,.56,.08), emer=vec3(.02,.74,.34), hot=vec3(1.,.78,.48);
  if(r>1.03) return vec3(1.,.80,.52)*.9;
  if(r<.31) return hot*1.6;
  if(r>.865) return gold*1.15;
  if(r>.69) return mix(gold,emer,par)*1.05;
  vec3 c=mix(ruby,sap,par); return mix(c,gold,smoothstep(.55,.66,r)*.35);
}
void main(){
  int id=gl_VertexID;
  vec2 pos=uLinear>.5?atlasPosLinear(id,uSlice):atlasPos(id,uSlice);
  vec2 fin=atlasSlice(id,uSlices-1);
  float h1=rnd(id,0),h2=rnd(id,1),h3=rnd(id,2),h4=rnd(id,3),h5=rnd(id,4);
  float z=h1*2.-1.;
  float foc=smoothstep(.50+.07*h3,.93+.04*h3,uP);
  pos+=uDrift*(1.-foc)*.03*vec2(sin(uTime*.23+h4*6.283),cos(uTime*.19+h2*6.283));
  vec2 px=lens(pos,z,foc,uScale,uPar,uUnit);
  bool dust=length(fin)>1.03;
  float rF=9.+24.*h2*h2+16.*abs(z), rS=dust?(1.5+1.7*h5):(1.4+2.4*h5*h5);
  float blur=(1.-uCompact)*(1.-uCompact)*smoothstep(.55,.98,uP);
  rS+=blur*(24.+32.*h2);
  vec3 fogc=mix(vec3(.11,.14,.42),vec3(.36,.17,.55),h4);
  fogc=mix(fogc,vec3(.08,.36,.52),step(.93,h5)*.8);
  float mg=smoothstep(.62,.95,uP+.10*(h3-.5));
  float tw=1.+.18*foc*sin(uTime*2.7+h1*60.);
  vec3 col=mix(fogc,glass(fin)*(dust?.45:1.),mg)*(.85+.3*h1)*tw;
  mote(px,foc,rF,rS,col);
}`, MOTE_FS);

  const beadP = prog(gl, head() + `
uniform vec2 uCenter, uRes; uniform float uHalf; out vec2 vQ;
void main(){
  vec2 q=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.;
  vQ=q; gl_Position=vec4(((uCenter+q*uHalf)/uRes)*2.-1.,0.,1.);
}`, head() + `
in vec2 vQ; uniform float uI, uStretch, uTime; uniform vec3 uCol; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 q=vQ, qs=vec2(q.x,q.y/(1.+uStretch));
  float r=length(qs), core=exp(-r*r*1100.)*9., halo=.42/(1.+r*r*260.);
  float star=exp(-abs(q.x)*60.)*exp(-abs(q.y)*5.)+exp(-abs(q.y)*60.)*exp(-abs(q.x)*5.);
  float bloom=exp(-r*r*42.)*.18, hal=exp(-r*r*18.)*.06;
  float edge=1.-smoothstep(.35,.94,length(q));
  float pulse=.93+.07*sin(uTime*2.3);
  vec3 hdr=(uCol*(core+halo+star*.55+bloom)+vec3(1.,.36,.16)*hal)*uI*pulse;
  vec3 rgb=pow(aces(hdr),vec3(1./2.2))*edge;
  o=vec4(rgb,1.);
}`);

  function drawBeadClean({ W, H, res, unit, time, dim }) {
    const cw = canvas.clientWidth || W, ch = canvas.clientHeight || H;
    const cx = bead.x * cw, cy = bead.y * ch;
    const inten = 0.5 * dim * (bead.dragging ? 1.25 : 1);
    if (inten <= 0.001) return;
    bindVAO(gl);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.useProgram(beadP);
    gl.uniform2f(beadP.u('uCenter'), cx * (W / cw), H - cy * (H / ch));
    gl.uniform2f(beadP.u('uRes'), W, H);
    gl.uniform1f(beadP.u('uHalf'), (190 / 3) * unit);
    gl.uniform1f(beadP.u('uI'), inten);
    gl.uniform1f(beadP.u('uStretch'), Math.min(1.8, Math.abs(bead.v) * 0.55));
    gl.uniform1f(beadP.u('uTime'), time);
    gl.uniform3f(beadP.u('uCol'), 1, 0.87, 0.62);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const stepsLabel = () => (cfg.n === Infinity ? (cfg.ddpm ? 'DDPM, 34 steps' : 'exact flow (DDIM, ∞ steps)') : `${cfg.ddpm ? 'DDPM' : 'DDIM'}, ${cfg.n} step${cfg.n === 1 ? '' : 's'}`);
  let reportKey = '';
  function reportBeat(pe) {
    const b = BEATS[beat];
    const met = beat === 0 ? pe < 0.05 : pe > 0.95 && cfg.notch === b.notch && cfg.ddpm === b.ddpm && atlas.done;
    const notes = [`Sampler: ${stepsLabel()}`, `Focus ${Math.round(pe * 100)}%`];
    const key = met + notes[0] + Math.round(pe * 10);
    if (key === reportKey) return;
    reportKey = key;
    host.report({ met, notes });
    host.describe(`Focus ${Math.round(pe * 100)} percent. ${stepsLabel()}. ${pe > 0.95 ? (finalRms < 0.5 ? 'The grains have collapsed towards the average.' : 'The rose window has formed.') : 'The picture is still static.'}`);
  }

  runScene(host, {
    spark, spark2: bead, atlas,
    ready: () => atlas.done,
    set2(q) {
      const idx = notchOf(q);
      if (idx < STEPS.length - 1) hasChangedSteps = true;
      applyConfig(q, cfg.ddpm);
    },
    extra: { K, N },
    frame({ now, dt, time, still: isStill }) {
      atlas.step(2);
      if (atlas.done && rmsVer !== atlas.version) {
        rmsVer = atlas.version;
        const fin = atlas.readSlice(atlas.slices - 1);
        threadsSmooth.setSlice(fin);
        threadsLin.setSlice(fin);
        let s2 = 0, cnt = 0;
        for (let i = 0; i < N; i += 16) { const x = fin[2 * i], y = fin[2 * i + 1]; s2 += x * x + y * y; cnt++; }
        finalRms = Math.sqrt(s2 / Math.max(1, cnt));
      }
      const pe = spark.step(dt, { lim: atlas.lim, now, reduced, still: isStill });
      bead.step(dt, { lim: 1, now, reduced, still: isStill });
      const par = lens.step(dt);
      const { W, H, res, scale, unit } = glow.begin();

      const activeThreads = cfg.ode ? threadsSmooth : threadsLin;
      let threadsT = 0;
      const wptr = lens.world(W, H, scale);
      if (atlas.done && pe > .95 && wptr && !spark.dragging && !bead.dragging) {
        threadsT = activeThreads.pick(wptr[0], wptr[1], 0.11, 250) ? 1 : 0;
      }
      threadsA += (threadsT - threadsA) * Math.min(1, dt * 5);

      const idle = isStill ? 0 : now - spark.lastTouch;
      let capKey = '';
      if (!isStill && ddpmUntil > now) {
        capKey = 'ddpm';
      } else if (pe < .05) {
        capKey = time > 1.2 ? 'a' : '';
      } else if (pe < .62) {
        capKey = 'b';
      } else if (pe > .95) {
        if (cfg.n <= 2) {
          capKey = 'few';
        } else if (cfg.n >= 5 && cfg.n <= 13) {
          capKey = 'mid';
        } else if (cfg.n === Infinity && hasChangedSteps && !isStill && flowUntil > now) {
          capKey = 'flow';
        } else if (pe > .97) {
          capKey = (idle > 4500 || activeThreads.count) ? 'd' : 'c';
        }
      }
      say(capKey);
      reportBeat(pe);

      const compact = Math.min(1, finalRms / 0.66);
      const irisMix = 1 - (1 - Math.max(0.62, Math.pow(compact, 0.75))) * smoothstep(0.55, 0.98, pe);
      const raysGain = 0.30 + 0.70 * compact;

      sky.draw({ p: pe, time, unit, res });
      activeThreads.draw({ alpha: threadsA, res, scale, unit, par });

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(moteP);
      atlas.bind(moteP, 0);
      setMoteUniforms(gl, moteP, { res, unit, maxPoint, flux: fluxFor(pe) * irisMix });
      gl.uniform1f(moteP.u('uSlice'), pe * (atlas.slices - 1));
      gl.uniform1f(moteP.u('uP'), pe);
      gl.uniform1f(moteP.u('uTime'), reduced ? 0 : time);
      gl.uniform1f(moteP.u('uScale'), scale);
      gl.uniform1f(moteP.u('uDrift'), (reduced || isStill) ? 0 : 1);
      gl.uniform1f(moteP.u('uLinear'), cfg.ode ? 0 : 1);
      gl.uniform1f(moteP.u('uCompact'), compact);
      gl.uniform2f(moteP.u('uPar'), par[0], par[1]);
      gl.drawArrays(gl.POINTS, 0, N);

      const sparkDim = (atlas.done || atlas.ready > 2) ? 1 : 0.35;
      const hideCross = 1 - (1 - compact) * smoothstep(0.85, 0.98, pe);
      spark.draw(gl, { res, unit, time, dim: sparkDim * hideCross });

      const foc = smoothstep(.5, .95, pe);
      glow.finish({
        exposure: 1.0, bloom: .55 + .25 * foc, halation: .35,
        rays: .04 + 1.1 * foc * foc * raysGain, grain: (reduced || isStill) ? 0 : .035, time
      });
      drawBeadClean({ W, H, res, unit, time: reduced ? 0 : time, dim: sparkDim });
    }
  });
}
