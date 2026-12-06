// WebGL 2 context, shader/texture/target helpers, PRNG and Gaussian sampling.
// Ported from sketches/divine/kit/gl.js for the site: no DOM fallback (the React
// stage renders one), no window globals, and the context is released on dispose.
import { bindScope } from './scope.js';

let _gl = null, _vao = null;

export const FS_VS = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

export function head(def = {}) {
  let s = `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;\n`;
  if (typeof def === 'string') return s + def + '\n';
  for (const [k, v] of Object.entries(def)) s += `#define ${k} ${v}\n`;
  return s;
}

/** Thrown when the device cannot run the scene; the stage shows its still fallback. */
export class UnsupportedError extends Error {
  constructor(msg = 'This scene needs WebGL 2 with float render targets.') { super(msg); this.name = 'UnsupportedError'; this.unsupported = true; }
}

const hasMatch = (q) => typeof matchMedia === 'function' && matchMedia(q).matches;

/**
 * @param {HTMLCanvasElement} c
 * @param {object} [opts] context attributes
 * @param {import('./scope.js').Scope} [scope]
 */
export function createGL(c, opts = {}, scope = null) {
  const gl = c?.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', ...opts });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new UnsupportedError();
  gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_float_blend');
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); _gl = gl; _vao = vao;
  if (scope) {
    bindScope(gl, scope);
    scope.add(() => {
      if (_gl === gl) { _gl = null; _vao = null; }
      try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* ignore */ }
    });
  }
  const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const coarse = hasMatch('(pointer:coarse)') || Math.min(c.clientWidth || innerWidth, c.clientHeight || innerHeight) < 520;
  const reduced = hasMatch('(prefers-reduced-motion: reduce)');
  const maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
  return {
    gl, canvas: c, vao, coarse, reduced, params, maxPoint,
    still: params.has('still'), fast: params.has('fast'),
    prog: (vs, fs) => prog(gl, vs, fs), tex2D: (...a) => tex2D(gl, ...a),
    target: (...a) => target(gl, ...a), bindTex: (...a) => bindTex(gl, ...a)
  };
}

function sh(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    if (gl.isContextLost()) throw new UnsupportedError('The WebGL context was lost.');
    throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n'));
  }
  return s;
}

export function prog(a, b, c) {
  const [gl, vs, fs] = typeof a === 'string' ? [_gl, a, b] : [a, b, c], p = gl.createProgram();
  gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    if (gl.isContextLost()) throw new UnsupportedError('The WebGL context was lost.');
    throw new Error(gl.getProgramInfoLog(p));
  }
  const u = {}; p.u = n => (n in u) ? u[n] : (u[n] = gl.getUniformLocation(p, n));
  return p;
}

export function tex2D(a, ...r) {
  const [gl, w, h, ifmt, fmt, type, data, lin] = typeof a === 'number' ? [_gl, a, ...r] : [a, ...r];
  const t = gl.createTexture(), f = lin ? gl.LINEAR : gl.NEAREST;
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

export function target(a, b, c, d) {
  const [gl, w, h, o] = typeof a === 'number' ? [_gl, a, b, c || {}] : [a, b, c, d || {}];
  const t = tex2D(gl, w, h, o.ifmt ?? gl.RGBA16F, o.fmt ?? gl.RGBA, o.type ?? gl.HALF_FLOAT, null, o.linear ?? true);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, f, w, h, dispose() { gl.deleteFramebuffer(f); gl.deleteTexture(t); } };
}

export function bindTex(a, b, c, d) {
  const [gl, unit, t, kind] = typeof a === 'number' ? [_gl, a, b, c] : [a, b, c, d];
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind || gl.TEXTURE_2D, t);
}

export const bindVAO = (gl = _gl) => { if (_vao && gl === _gl) gl.bindVertexArray(_vao); };
export const drawFS = (gl = _gl) => { bindVAO(gl); gl.drawArrays(gl.TRIANGLES, 0, 3); };

export const mulberry = a => () => {
  a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

export function gaussianPairs(n, seed = 20261206) {
  const rnd = typeof seed === 'function' ? seed : mulberry(seed), out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const u = Math.max(1e-9, rnd()), v = rnd(), r = Math.sqrt(-2 * Math.log(u)); out[2 * i] = r * Math.cos(2 * Math.PI * v); out[2 * i + 1] = r * Math.sin(2 * Math.PI * v); }
  return out;
}

export const clamp01 = x => Math.max(0, Math.min(1, x));
export const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
