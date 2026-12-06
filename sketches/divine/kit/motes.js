// Mote vertex/fragment GLSL strings (PCG hash, Catmull-Rom, energy-conserving bokeh disc-to-Gaussian) and iris curve.
import { smoothstep } from './gl.js';

export const PCG_GLSL = `
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float rnd(int id,int k){ return float(pcg(uint(id)*5u+uint(k)))/4294967295.; }
vec2 cr(vec2 a,vec2 b,vec2 c,vec2 d,float t){ return .5*((2.*b)+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t*t+(-a+3.*b-3.*c+d)*t*t*t); }
`;

export const mote = `
void mote(vec2 px, float foc, float rFuzzy, float rSharp, vec3 col){
  gl_Position=vec4(px/(uRes*.5),0.,1.);
  float r=min(mix(rFuzzy*uUnit,rSharp*uUnit,foc),(uMaxPt-2.)*.5);
  gl_PointSize=2.*r+2.;
  float ru=r/uUnit; float inten=uFlux/(ru*ru);
  vFocus=foc; vNorm=mix(.3745,1.59,foc);
  vCol=col*inten;
}
`;

export const MOTE_LIB = `
uniform vec2 uRes;
uniform float uUnit, uMaxPt, uFlux;
out vec3 vCol; out float vFocus; out float vNorm;
` + PCG_GLSL + mote;

export const MOTE_FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vFocus; in float vNorm; out vec4 o;
void main(){
  vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.) discard;
  float disc=(1.-smoothstep(.9,1.,d))*(.7+.6*smoothstep(.4,1.,d)); float gau=exp(-d*d*5.);
  o=vec4(vCol*vNorm*mix(disc,gau,vFocus),1.);
}`;

export function fluxFor(p, opts = {}) {
  const base = opts.base ?? 1.9, drop = opts.drop ?? 0.90, lo = opts.lo ?? 0.45, hi = opts.hi ?? 0.95;
  return base * (1 - drop * smoothstep(lo, hi, p));
}

export function setMoteUniforms(gl, p, { res, unit, maxPoint, flux }) {
  gl.uniform2f(p.u('uRes'), res[0], res[1]);
  gl.uniform1f(p.u('uUnit'), unit);
  gl.uniform1f(p.u('uMaxPt'), maxPoint);
  gl.uniform1f(p.u('uFlux'), flux);
}
