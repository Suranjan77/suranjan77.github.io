// Trajectory threads through an atlas for motes picked near a world-space cursor position.
import { head, prog, tex2D, bindTex, bindVAO } from './gl.js';
import { PCG_GLSL } from './motes.js';
import { atlasGLSL } from './atlas.js';

export function createThreads(gl, atlas, opts = {}) {
  const subd = opts.subd ?? 3, cap = Math.max(256, opts.max ?? 250), stride = opts.stride ?? 3;
  const def0 = opts.fromColor || opts.col0 || [0.28, 0.38, 1], def1 = opts.toColor || opts.col1 || [1, 0.74, 0.32];
  const idsTex = tex2D(gl, cap, 1, gl.R32F, gl.RED, gl.FLOAT, new Float32Array(cap), false), idsBuf = new Float32Array(cap);

  const threadP = prog(gl, head() + PCG_GLSL + atlasGLSL(atlas.side, atlas.slices) + `
uniform sampler2D uIds; uniform int uSubd; uniform float uA,uScale,uUnit; uniform vec2 uRes,uPar; uniform vec3 uCol0,uCol1; out vec4 vC;
void main(){
  int last=max(uSlices-1,1), seg=gl_VertexID/2, vtx=gl_VertexID&1, per=last*uSubd, th=seg/per, sg=seg%per;
  int id=int(texelFetch(uIds,ivec2(th,0),0).r+.5), li=sg/uSubd;
  float s=float(li)+float(sg%uSubd+vtx)/float(uSubd), u=s/float(last), z=rnd(id,0)*2.-1., foc=smoothstep(.50,.93,u);
  vec2 pos=${opts.linear ? 'atlasPosLinear' : 'atlasPos'}(id,s);
  gl_Position=vec4((pos*uScale+uPar*z*(1.-foc)*uUnit*30.)/(uRes*.5),0.,1.);
  vC=vec4(mix(uCol0,uCol1,smoothstep(.15,.9,u))*(.05+.55*u*u)*uA,1.);
}`, head() + `in vec4 vC; out vec4 o; void main(){ o=vC; }`);

  // End dots: a small point where each thread starts (the static) and one where it ends (the data).
  const endP = prog(gl, head() + PCG_GLSL + atlasGLSL(atlas.side, atlas.slices) + `
uniform sampler2D uIds; uniform float uA,uScale,uUnit; uniform vec2 uRes; uniform vec3 uCol0,uCol1; out vec3 vC;
void main(){
  int th=gl_VertexID/2, e=gl_VertexID&1, id=int(texelFetch(uIds,ivec2(th,0),0).r+.5);
  vec2 pos=atlasSlice(id,e==0?0:uSlices-1);
  gl_Position=vec4(pos*uScale/(uRes*.5),0.,1.); gl_PointSize=(e==0?5.:6.)*max(uUnit,.6);
  vC=(e==0?uCol0:uCol1)*uA*(e==0?.9:1.4);
}`, head() + `in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard; o=vec4(vC*exp(-d*2.5),1.); }`);

  let cached = null, ver = -1, count = 0;

  function pick(ux, uy, radius = 0.11, max = opts.max ?? 250, sliceData = null) {
    if (!sliceData && atlas.done && (!cached || ver !== atlas.version)) { cached = atlas.readSlice(atlas.slices - 1); ver = atlas.version; }
    const data = sliceData || cached;
    if (!data) return (count = 0);
    const R2 = radius * radius, lim = Math.min(cap, max), N = atlas.count;
    let n = 0;
    for (let i = 0; i < N && n < lim; i++) {
      const dx = data[2 * i] - ux, dy = data[2 * i + 1] - uy;
      if (dx * dx + dy * dy < R2 && (stride <= 1 || (i * 2654435761 >>> 0) % stride === 0)) idsBuf[n++] = i;
    }
    gl.bindTexture(gl.TEXTURE_2D, idsTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cap, 1, gl.RED, gl.FLOAT, idsBuf);
    return (count = n);
  }

  function draw(a, b) {
    const o = (b || a) || {}, alpha = o.alpha ?? 1;
    if (count === 0 || alpha <= 0.01) return;
    const res = o.res || [gl.drawingBufferWidth, gl.drawingBufferHeight], s = Math.min(res[0], res[1]);
    const par = o.par || [0, 0], c0 = o.fromColor || o.col0 || def0, c1 = o.toColor || o.col1 || def1;
    bindVAO(gl); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(threadP);
    atlas.bind(threadP, 0); bindTex(gl, 1, idsTex, gl.TEXTURE_2D);
    gl.uniform1i(threadP.u('uIds'), 1); gl.uniform1i(threadP.u('uSubd'), subd);
    gl.uniform2f(threadP.u('uRes'), res[0], res[1]); gl.uniform1f(threadP.u('uScale'), o.scale ?? (s * 0.44));
    gl.uniform1f(threadP.u('uUnit'), o.unit ?? (s / 900)); gl.uniform2f(threadP.u('uPar'), par[0], par[1]);
    gl.uniform1f(threadP.u('uA'), alpha);
    gl.uniform3f(threadP.u('uCol0'), c0[0], c0[1], c0[2]); gl.uniform3f(threadP.u('uCol1'), c1[0], c1[1], c1[2]);
    gl.drawArrays(gl.LINES, 0, count * Math.max(1, atlas.slices - 1) * subd * 2);
    if (o.ends) {
      gl.useProgram(endP); atlas.bind(endP, 0); bindTex(gl, 1, idsTex, gl.TEXTURE_2D);
      gl.uniform1i(endP.u('uIds'), 1); gl.uniform2f(endP.u('uRes'), res[0], res[1]);
      gl.uniform1f(endP.u('uScale'), o.scale ?? (s * 0.44)); gl.uniform1f(endP.u('uUnit'), o.unit ?? (s / 900)); gl.uniform1f(endP.u('uA'), alpha);
      gl.uniform3f(endP.u('uCol0'), c0[0], c0[1], c0[2]); gl.uniform3f(endP.u('uCol1'), c1[0], c1[1], c1[2]);
      gl.drawArrays(gl.POINTS, 0, count * 2);
    }
  }

  return { pick, draw, get ids() { return idsBuf.subarray(0, count); }, setSlice(d) { cached = d; ver = atlas.version; }, get count() { return count; }, clear() { count = 0; } };
}
