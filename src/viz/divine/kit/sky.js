// Dusk-to-dawn sky with two-layer procedural starfield and warm arrival glow.
import { FS_VS, head, prog, drawFS } from './gl.js';

const N0 = [0.004, 0.005, 0.022], N1 = [0.016, 0.020, 0.070];
const D0 = [0.003, 0.005, 0.030], D1 = [0.016, 0.008, 0.045], D2 = [0.50, 0.17, 0.12], HOR = [1.0, 0.55, 0.22];

function parseArrival(a) {
  if (!a) return [D0, D1, D2, 0.20];
  if (Array.isArray(a) && Array.isArray(a[0])) return a.length === 2 ? [a[0], a[0], a[1], 0.20] : [a[0], a[1], a[2], a[3] ?? 0.20];
  if (!Array.isArray(a)) return [a.top || D0, a.mid || D1, a.low || a.color || D2, a.amount ?? 0.20];
  const [r, g, b] = a;
  return Math.max(r, g, b) > 0.12
    ? [[0.003 + r * 0.01, 0.005 + g * 0.01, 0.022 + b * 0.02], [0.008 + r * 0.04, 0.006 + g * 0.04, 0.025 + b * 0.05], [r, g, b], 0.20]
    : [[r * 0.4, g * 0.4, b * 0.5], [r, g, b], [r * 8, g * 8, b * 8], 0.20];
}

function parseHorizon(h, a) {
  if (h == null) {
    if (Array.isArray(a) && typeof a[0] === 'number' && Math.max(...a) > 0.12) {
      return [[Math.min(1, a[0] * 1.5 + 0.25), Math.min(1, a[1] * 1.5 + 0.12), Math.min(1, a[2] * 1.5 + 0.06)], 0.05];
    }
    return [HOR, 0.05];
  }
  if (typeof h === 'number') return [HOR, h];
  if (Array.isArray(h)) return [[h[0], h[1], h[2]], h[3] ?? 0.05];
  return [h.color || h.col || HOR, h.strength ?? h.gain ?? 0.05];
}

export function createSky(gl) {
  const skyP = prog(gl, FS_VS, head() + `in vec2 vUv;
uniform float uP,uTime,uUnit,uStars,uDawnAmt,uHorStr; uniform vec2 uRes;
uniform vec3 uNight0,uNight1,uDawn0,uDawn1,uDawn2,uHorCol; out vec4 o;
float h12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
void main(){
  vec2 uv=vUv; float h=1.-uv.y, k=smoothstep(.12,.95,uP);
  vec3 dawn=mix(uDawn0,uDawn1,smoothstep(0.,.6,h));
  dawn=mix(dawn,uDawn2,pow(smoothstep(.62,1.,h),2.6)*uDawnAmt);
  vec3 col=mix(mix(uNight0,uNight1,h),dawn,k);
  vec2 c=(uv-.5)*vec2(uRes.x/uRes.y,1.);
  col+=uHorCol*exp(-dot(c,c)*4.5)*uHorStr*k*k;
  float st=0.;
  for(int L=0;L<2;L++){
    float cs=(L==0?7.:13.)*uUnit; vec2 g=floor(gl_FragCoord.xy/cs); float hh=h12(g+float(L)*17.);
    if(hh>uStars){ vec2 f=fract(gl_FragCoord.xy/cs)-.5, off=(vec2(h12(g+3.1),h12(g+7.7))-.5)*.6; float d=length((f-off)*cs);
      st+=exp(-d*d*1.4/(uUnit*uUnit))*(.25+.9*h12(g+1.3))*(.8+.2*sin(uTime*1.7+hh*90.)); }
  }
  o=vec4(col+vec3(.75,.82,1.)*st*(1.-.88*k)*.8,1.);
}`);

  function draw(o = {}) {
    const res = o.res || [gl.drawingBufferWidth, gl.drawingBufferHeight], unit = o.unit ?? (Math.min(res[0], res[1]) / 900);
    const n0 = o.night ? (Array.isArray(o.night[0]) ? o.night[0] : o.night) : N0;
    const n1 = o.night ? (Array.isArray(o.night[0]) ? o.night[1] : o.night.map(v => v * 3.2)) : N1;
    const [d0, d1, d2, dAmt] = parseArrival(o.arrival), [hc, hs] = parseHorizon(o.horizon, o.arrival);
    gl.disable(gl.BLEND); gl.useProgram(skyP);
    gl.uniform1f(skyP.u('uP'), o.p ?? 0); gl.uniform1f(skyP.u('uTime'), o.time ?? 0);
    gl.uniform1f(skyP.u('uUnit'), unit); gl.uniform2f(skyP.u('uRes'), res[0], res[1]);
    gl.uniform3f(skyP.u('uNight0'), n0[0], n0[1], n0[2]); gl.uniform3f(skyP.u('uNight1'), n1[0], n1[1], n1[2]);
    gl.uniform3f(skyP.u('uDawn0'), d0[0], d0[1], d0[2]); gl.uniform3f(skyP.u('uDawn1'), d1[0], d1[1], d1[2]);
    gl.uniform3f(skyP.u('uDawn2'), d2[0], d2[1], d2[2]);
    gl.uniform1f(skyP.u('uDawnAmt'), o.horizon === 0 ? 0 : dAmt);
    gl.uniform3f(skyP.u('uHorCol'), hc[0], hc[1], hc[2]); gl.uniform1f(skyP.u('uHorStr'), hs);
    gl.uniform1f(skyP.u('uStars'), o.stars === false || o.stars === 0 ? 2.0 : (o.stars ?? 0.9935));
    drawFS(gl);
  }
  return { draw, prog: skyP };
}
