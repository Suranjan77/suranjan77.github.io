// Precomputed GPU trajectory atlas (RG32F 2D texture array) with Heun ODE or custom step solver.
import { FS_VS, head, prog, bindTex, drawFS, gaussianPairs } from './gl.js';
import { PCG_GLSL } from './motes.js';
import { scopeOf } from './scope.js';

export const atlasGLSL = (defW = 256, defS = 48) => `
uniform sampler2DArray uAtlas; uniform int uW, uSlices;
vec2 atlasSlice(int id, int l){ int w=uW>0?uW:${defW}; return texelFetch(uAtlas,ivec3(id%w,id/w,l),0).rg; }
vec2 atlasPos(int id, float slice){
  int last=(uSlices>0?uSlices:${defS})-1; float s=clamp(slice,0.,float(max(last,0))-1e-4); int i=int(s); float f=s-float(i);
  vec2 a=atlasSlice(id,max(i-1,0)),b=atlasSlice(id,i),c=atlasSlice(id,min(i+1,last)),d=atlasSlice(id,min(i+2,last));
  return .5*((2.*b)+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f);
}
vec2 atlasPosLinear(int id, float slice){
  int last=(uSlices>0?uSlices:${defS})-1; float s=clamp(slice,0.,float(max(last,0))-1e-4); int i=int(s);
  return mix(atlasSlice(id,i),atlasSlice(id,min(i+1,last)),s-float(i));
}`;

export const ATLAS_GLSL = atlasGLSL();

export function createAtlas(gl, opts = {}) {
  const side = opts.side ?? 256, count = side * side;
  let T = opts.times ? Array.from(opts.times) : Array.from({ length: opts.slices ?? 48 }, (_, i, a) => 1 - i / Math.max(1, a.length - 1));
  let S = opts.slices ?? T.length;
  if (T.length !== S) T = Array.from({ length: S }, (_, i) => i / Math.max(1, S - 1));
  let depth = Math.max(S, opts.maxSlices ?? S), sub = opts.sub ?? 3;
  let initData = opts.init || gaussianPairs(count, opts.seed ?? 20261206);
  let curU = typeof opts.uniforms === 'function' ? opts.uniforms : { ...(opts.uniforms || {}) };
  let ver = 0, ready = 0;

  const mkTex = (kind, d) => {
    const t = gl.createTexture(); gl.bindTexture(kind, t);
    if (d) gl.texStorage3D(kind, 1, gl.RG32F, side, side, d); else gl.texStorage2D(kind, 1, gl.RG32F, side, side);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(kind, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(kind, p, gl.CLAMP_TO_EDGE);
    return t;
  };

  let tex = mkTex(gl.TEXTURE_2D_ARRAY, depth);
  let stCur = mkTex(gl.TEXTURE_2D, 0), stNext = mkTex(gl.TEXTURE_2D, 0);
  const stA = stCur, stB = stNext, fbo = gl.createFramebuffer();

  const isStep = !!opts.stepGLSL;
  const body = isStep ? opts.stepGLSL.replace(/\bvec2\s+step\s*\(/g, 'vec2 _atlasStep(') : opts.driftGLSL;
  const solveP = prog(gl, FS_VS, head({ SIDE: side }) + (/\buint\s+pcg\b/.test(body) ? '' : PCG_GLSL) + `
in vec2 vUv; uniform sampler2D uState; uniform float uT0,uT1; uniform int uSub,uSlice;
layout(location=0) out vec2 oState; layout(location=1) out vec2 oAtlas;\n` + body + (isStep
    ? `\nvoid main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec2 x=_atlasStep(texelFetch(uState,c,0).rg,uT0,uT1,c.y*${side}+c.x,uSlice); oState=x; oAtlas=x; }`
    : `\nvoid main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec2 x=texelFetch(uState,c,0).rg; float t=uT0,h=(uT1-uT0)/float(uSub);
  for(int s=0;s<uSub;s++){ vec2 k1=drift(x,t),k2=drift(x+h*k1,t+h); x+=.5*h*(k1+k2); t+=h; } oState=x; oAtlas=x; }`));

  const uTypes = {}, nAct = gl.getProgramParameter(solveP, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < nAct; i++) { const inf = gl.getActiveUniform(solveP, i); if (inf) uTypes[inf.name.replace(/\[0\]$/, '')] = inf.type; }

  function applyU(u) {
    if (!u) return;
    if (typeof u === 'function') return u(gl, solveP);
    let unit = 1;
    for (const [k, v] of Object.entries(u)) {
      const loc = v !== undefined && k !== 'times' ? solveP.u(k) : null, tp = uTypes[k];
      if (loc === null || !tp) continue;
      if (tp === gl.SAMPLER_2D || tp === gl.SAMPLER_2D_ARRAY) { bindTex(gl, unit, v.tex || v, tp === gl.SAMPLER_2D ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY); gl.uniform1i(loc, unit++); }
      else if (tp === gl.FLOAT) gl.uniform1f(loc, v);
      else if (tp === gl.INT || tp === gl.BOOL) gl.uniform1i(loc, v);
      else if (tp === gl.UNSIGNED_INT) gl.uniform1ui(loc, v);
      else if (tp === gl.FLOAT_VEC2) gl.uniform2fv(loc, v);
      else if (tp === gl.FLOAT_VEC3) gl.uniform3fv(loc, v);
      else if (tp === gl.FLOAT_VEC4) gl.uniform4fv(loc, v);
      else if (tp === gl.INT_VEC2) gl.uniform2iv(loc, v);
    }
  }

  function reset() {
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, side, side, 1, gl.RG, gl.FLOAT, initData);
    stCur = stA; stNext = stB;
    gl.bindTexture(gl.TEXTURE_2D, stCur); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, side, side, gl.RG, gl.FLOAT, initData);
    ready = 0; ver++;
  }
  reset();

  function solveOne(i) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stNext, 0);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, tex, 0, i);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, side, side); gl.disable(gl.BLEND); gl.useProgram(solveP);
    bindTex(gl, 0, stCur, gl.TEXTURE_2D); gl.uniform1i(solveP.u('uState'), 0);
    gl.uniform1f(solveP.u('uT0'), T[i - 1]); gl.uniform1f(solveP.u('uT1'), T[i]);
    gl.uniform1i(solveP.u('uSub'), sub); gl.uniform1i(solveP.u('uSlice'), i);
    applyU(curU); drawFS(gl);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    [stCur, stNext] = [stNext, stCur];
  }

  let stepped = false;
  function step(n = 2) { stepped = true; for (let k = 0; k < n && ready < S - 1; k++) solveOne(++ready); return ready >= S - 1; }
  const scope = scopeOf(gl);
  const raf = scope ? f => scope.raf(f) : requestAnimationFrame;
  const autoTick = () => { if (ready < S - 1) { if (!stepped) step(2); stepped = false; raf(autoTick); } };
  raf(autoTick);

  function resolve(nu, no = {}) {
    const wasDone = ready >= S - 1;
    if (typeof nu === 'function') curU = nu; else if (nu) curU = { ...(typeof curU === 'object' ? curU : {}), ...nu };
    const nt = no.times || (Array.isArray(nu?.times) ? nu.times : null);
    if (nt) { T = Array.from(nt); S = T.length; if (S > depth) { gl.deleteTexture(tex); depth = Math.max(64, S); tex = mkTex(gl.TEXTURE_2D_ARRAY, depth); } }
    if (no.sub !== undefined) sub = no.sub;
    if (no.init) initData = no.init;
    reset();
    if (no.instant) step(S); else if (wasDone) raf(autoTick);
  }

  let cp = null, rt = null, cfbo = null, cbuf = null;
  function readSlice(i = S - 1) {
    const sl = Math.max(0, Math.min(S - 1, i | 0));
    if (!cp) {
      cp = prog(gl, FS_VS, head() + `in vec2 vUv; uniform sampler2DArray uAtlas; uniform int uL; out vec4 o; void main(){ o=vec4(texelFetch(uAtlas,ivec3(ivec2(gl_FragCoord.xy),uL),0).rg,0.,1.); }`);
      rt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, side, side);
      cfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, cfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0);
      cbuf = new Float32Array(count * 4);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, cfbo); gl.viewport(0, 0, side, side); gl.disable(gl.BLEND);
    gl.useProgram(cp); bindTex(gl, 0, tex, gl.TEXTURE_2D_ARRAY); gl.uniform1i(cp.u('uAtlas'), 0); gl.uniform1i(cp.u('uL'), sl);
    drawFS(gl); gl.readPixels(0, 0, side, side, gl.RGBA, gl.FLOAT, cbuf); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const out = new Float32Array(count * 2);
    for (let k = 0; k < count; k++) { out[2 * k] = cbuf[4 * k]; out[2 * k + 1] = cbuf[4 * k + 1]; }
    return out;
  }

  const bind = (p, unit = 0) => { bindTex(gl, unit, tex, gl.TEXTURE_2D_ARRAY); gl.uniform1i(p.u('uAtlas'), unit); gl.uniform1i(p.u('uW'), side); gl.uniform1i(p.u('uSlices'), S); };

  return {
    get tex() { return tex; }, side, count, get slices() { return S; }, get times() { return T; },
    get ready() { return ready; }, get done() { return ready >= S - 1; }, get lim() { return S <= 1 ? 1 : ready / (S - 1); },
    get version() { return ver; }, get glsl() { return atlasGLSL(side, S); },
    step, update: step, resolve, readSlice, bind
  };
}
