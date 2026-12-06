// HDR framebuffer, 6-level dual-filter bloom, radial shafts, ACES + halation + grain composite.
import { FS_VS, head, prog, target, bindTex, drawFS } from './gl.js';

const H = head();

export function createGlow(gl, opts = {}) {
  const canvas = opts.canvas || gl.canvas;
  const coarse = opts.coarse ?? (matchMedia('(pointer:coarse)').matches || Math.min(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight) < 520);
  const maxDpr = opts.maxDpr ?? (coarse ? 1.5 : 1.75);

  const downP = prog(gl, FS_VS, H + `in vec2 vUv; uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uPre; out vec4 o;
vec3 pre(vec3 c){ float b=max(c.r,max(c.g,c.b)),k=clamp(b,0.,.6); k=k*k/1.2001; return c*(max(b-.30,k)/max(b,1e-4)); }
void main(){
  vec3 a=texture(uSrc,vUv+uTexel*vec2(-1.,-1.)).rgb,b=texture(uSrc,vUv+uTexel*vec2(1.,-1.)).rgb,c=texture(uSrc,vUv+uTexel*vec2(-1.,1.)).rgb,d=texture(uSrc,vUv+uTexel*vec2(1.,1.)).rgb;
  if(uPre>.5){ a=pre(a); b=pre(b); c=pre(c); d=pre(d); } o=vec4((a+b+c+d)*.25,1.); }`);

  const upP = prog(gl, FS_VS, H + `in vec2 vUv; uniform sampler2D uLow,uHigh; uniform vec2 uTexel; uniform float uW; out vec4 o;
void main(){
  vec3 s=texture(uLow,vUv).rgb*4.+(texture(uLow,vUv+uTexel*vec2(-1.,0.)).rgb+texture(uLow,vUv+uTexel*vec2(1.,0.)).rgb+texture(uLow,vUv+uTexel*vec2(0.,-1.)).rgb+texture(uLow,vUv+uTexel*vec2(0.,1.)).rgb)*2.;
  s+=texture(uLow,vUv+uTexel*vec2(-1.,-1.)).rgb+texture(uLow,vUv+uTexel*vec2(1.,-1.)).rgb+texture(uLow,vUv+uTexel*vec2(-1.,1.)).rgb+texture(uLow,vUv+uTexel*vec2(1.,1.)).rgb;
  o=vec4(texture(uHigh,vUv).rgb+s/16.*uW,1.); }`);

  const raysP = prog(gl, FS_VS, H + `in vec2 vUv; uniform sampler2D uSrc; uniform vec2 uC; uniform float uLen,uThr; out vec4 o;
void main(){ vec2 dir=(uC-vUv)*uLen/48.,uv=vUv; vec3 acc=vec3(0.); float w=1.;
  for(int i=0;i<48;i++){ uv+=dir; acc+=max(texture(uSrc,uv).rgb-vec3(uThr),0.)*w; w*=.955; } o=vec4(acc/18.,1.); }`);

  const compP = prog(gl, FS_VS, H + `in vec2 vUv; uniform sampler2D uHdr,uBloom,uWide,uRays;
uniform float uExp,uBl,uHal,uRay,uCA,uVig,uGrain,uTime; uniform vec2 uRes; uniform vec3 uHalCol; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float h12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
void main(){
  vec2 c=vUv-.5; float r2=dot(c,c), g; vec2 off=c*uCA*r2;
  vec3 hdr=vec3(texture(uHdr,vUv+off).r,texture(uHdr,vUv).g,texture(uHdr,vUv-off).b);
  vec3 col=aces(hdr*uExp+texture(uBloom,vUv).rgb*uBl+texture(uWide,vUv).rgb*uHalCol*uHal+texture(uRays,vUv).rgb*uRay);
  col=pow(col*(1.-uVig*smoothstep(.15,.75,r2*1.6)),vec3(1./2.2));
  g=h12(gl_FragCoord.xy+fract(uTime)*91.)-.5; col+=g*uGrain*(1.-.5*dot(col,vec3(.33)));
  o=vec4(col,1.); }`);

  let W = 0, Hh = 0, hdr = null, rays = null, bDown = [], bUp = [];
  const pass = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : Hh); };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (w === W && h === Hh) return;
    if (hdr) { hdr.dispose(); rays.dispose(); bDown.forEach(b => b.dispose()); bUp.forEach(b => b.dispose()); }
    W = w; Hh = h; canvas.width = w; canvas.height = h;
    hdr = target(gl, w, h); rays = target(gl, Math.max(2, w >> 1), Math.max(2, h >> 1));
    bDown = []; bUp = [];
    for (let i = 1; i <= 6; i++) { const bw = Math.max(2, w >> i), bh = Math.max(2, h >> i); bDown.push(target(gl, bw, bh)); bUp.push(target(gl, bw, bh)); }
  }
  resize(); // begin() re-checks the size every frame, so no window listener is needed.

  function begin(clear = false) {
    resize(); pass(hdr); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); gl.disable(gl.BLEND);
    if (clear) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    const s = Math.min(W, Hh);
    return { W, H: Hh, res: [W, Hh], scale: s * 0.44, unit: s / 900, dpr: W / (canvas.clientWidth || 1) };
  }

  function finish(o = {}) {
    gl.disable(gl.BLEND);
    let src = hdr;
    gl.useProgram(downP); gl.uniform1i(downP.u('uSrc'), 0);
    for (let i = 0; i < 6; i++) {
      const d = bDown[i]; pass(d); bindTex(gl, 0, src.t);
      gl.uniform2f(downP.u('uTexel'), 1 / src.w, 1 / src.h); gl.uniform1f(downP.u('uPre'), i ? 0 : 1);
      drawFS(gl); src = d;
    }
    let low = bDown[5];
    gl.useProgram(upP); gl.uniform1i(upP.u('uLow'), 0); gl.uniform1i(upP.u('uHigh'), 1); gl.uniform1f(upP.u('uW'), 1);
    for (let i = 4; i >= 0; i--) {
      const u = bUp[i]; pass(u); bindTex(gl, 0, low.t); bindTex(gl, 1, bDown[i].t);
      gl.uniform2f(upP.u('uTexel'), 1 / low.w, 1 / low.h); drawFS(gl); low = u;
    }
    const rc = o.raysCentre || o.raysCenter || [0.5, 0.5], hc = o.halationColor || [1, 0.36, 0.16];
    pass(rays); gl.useProgram(raysP); bindTex(gl, 0, hdr.t); gl.uniform1i(raysP.u('uSrc'), 0);
    gl.uniform2f(raysP.u('uC'), rc[0], rc[1]); gl.uniform1f(raysP.u('uLen'), o.raysLength ?? 1); gl.uniform1f(raysP.u('uThr'), o.raysThreshold ?? 0.10);
    drawFS(gl);

    pass(null); gl.useProgram(compP);
    [hdr.t, bUp[0].t, bUp[3].t, rays.t].forEach((t, i) => bindTex(gl, i, t));
    ['uHdr', 'uBloom', 'uWide', 'uRays'].forEach((n, i) => gl.uniform1i(compP.u(n), i));
    const u1 = (n, v) => gl.uniform1f(compP.u(n), v);
    u1('uExp', o.exposure ?? 1); u1('uBl', o.bloom ?? 0.65); u1('uHal', o.halation ?? 0.35);
    u1('uRay', o.rays ?? 0.04); u1('uCA', o.aberration ?? 0.012); u1('uVig', o.vignette ?? 0.72);
    u1('uGrain', o.grain ?? 0.035); u1('uTime', o.time ?? 0);
    gl.uniform3f(compP.u('uHalCol'), hc[0], hc[1], hc[2]); gl.uniform2f(compP.u('uRes'), W, Hh);
    drawFS(gl);
  }

  return {
    resize, begin, finish,
    get width() { return W; }, get height() { return Hh; }, get res() { return [W, Hh]; },
    get scale() { return Math.min(W, Hh) * 0.44; }, get unit() { return Math.min(W, Hh) / 900; },
    get dpr() { return W / (canvas.clientWidth || 1); }, get hdr() { return hdr; }
  };
}
