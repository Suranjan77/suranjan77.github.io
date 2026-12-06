# Divine Kit (`sketches/divine/kit/`)

Plain ES modules on raw WebGL 2, zero build step, zero external dependencies. Every chapter in `sketches/divine/<track>/<slug>.html` imports from `../kit/<module>.js`.

## Scene units & conventions

- **World coordinates (`pos`):** `(0, 0)` is screen centre, `+x` right, `+y` up. `scale = min(W, H) * 0.44` maps `[-1, 1]` on the short axis cleanly inside the frame with breathing room above the caption band (bottom 15%).
- **Reference pixel unit (`unit`):** `unit = min(W, H) / 900`. Mote radii (`rFuzzy`, `rSharp`) and spark sizes scale by `unit` automatically so laptop, 4K, and phone screens read alike.
- **Screen offset (`px`):** device pixels from screen centre (`vec2(0)` at centre, `+y` up). `lens(pos, z, foc, scale, par, unit)` converts world `pos` to `px`.

---

## Module reference

### `gl.js` — WebGL 2 context, shaders, textures, PRNG

- `createGL(canvas = '#c', ctxOpts = {})` -> `{ gl, canvas, vao, coarse, reduced, still, fast, params, maxPoint, prog, tex2D, target, bindTex }`
  - Requests WebGL 2 (`antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance'`), requires `EXT_color_buffer_float` (and opportunistically enables `OES_texture_float_linear` and `EXT_float_blend`), binds an empty VAO for `gl_VertexID` draws, or reveals `#nogl` and throws.
  - `coarse`: `true` on coarse pointer or short viewport side `< 520` px.
  - `reduced`: `prefers-reduced-motion: reduce`.
  - `maxPoint`: `ALIASED_POINT_SIZE_RANGE[1]`.
- `head(defines = {})` -> GLSL ES 3.00 header string (`#version 300 es`, `highp` float/int/sampler2D/sampler2DArray, plus `#define KEY VAL` lines if `defines` is an object or string).
- `FS_VS`: standalone `#version 300 es` full-screen triangle vertex shader (`out vec2 vUv;` in `[0, 1]`, draw with `drawFS(gl)` or `gl.drawArrays(gl.TRIANGLES, 0, 3)`).
- `prog(vs, fs)` or `prog(gl, vs, fs)` -> linked `WebGLProgram` with cached uniform lookup `p.u(name)`.
- `tex2D([gl,] w, h, ifmt, fmt, type, data, linear = false)` -> `CLAMP_TO_EDGE` `WebGLTexture`.
- `target([gl,] w, h, opts = {})` -> `{ t, f, w, h, dispose() }`. Defaults to `RGBA16F` (`HALF_FLOAT`, `linear: true`). For Mode C ping-pong state textures pass `{ ifmt: gl.RGBA32F, fmt: gl.RGBA, type: gl.FLOAT, linear: false }`.
- `bindTex([gl,] unit, tex, kind = gl.TEXTURE_2D)` -> binds texture on `TEXTURE0 + unit`.
- `drawFS(gl)` -> binds the empty VAO and draws the full-screen triangle (`3` vertices).
- `mulberry(seed)` -> deterministic PRNG function `() => float` in `[0, 1)`.
- `gaussianPairs(n, seed = 20261206)` -> `Float32Array(n * 2)` of standard normal `(x, y)` pairs via Box-Muller (accepts numeric seed or PRNG function).
- `clamp01(x)`, `smoothstep(a, b, x)`.

---

### `glow.js` — HDR target, 6-level dual-filter bloom, shafts & film composite

- `createGlow(gl, { canvas, coarse, maxDpr } = {})` -> `{ begin, finish, resize, width, height, res, scale, unit, dpr, hdr }`
  - Caps DPR to `1.5` on phones (`coarse`) and `1.75` on desktop.
  - `begin(clear = false)` -> resizes targets if needed, binds HDR `RGBA16F` framebuffer, disables blending, optionally clears to black, and returns `{ W, H, res: [W, H], scale, unit, dpr }`.
  - `finish(opts = {})` -> runs 6-level bloom, radial light shafts, ACES tone-map, halation, chromatic fringe, vignette, gamma `2.2`, and grain to screen.
    - Defaults (Refocus): `exposure: 1.0`, `bloom: 0.65`, `halation: 0.35`, `halationColor: [1, 0.36, 0.16]`, `rays: 0.04`, `raysCentre: [0.5, 0.5]` (alias `raysCenter`), `raysLength: 1.0`, `raysThreshold: 0.10`, `aberration: 0.012`, `vignette: 0.72`, `grain: 0.035`, `time: 0`.

---

### `sky.js` — Dusk-to-dawn sky & starfield

- `createSky(gl)` -> `{ draw, prog }`
  - `draw({ p = 0, time = 0, unit, res, arrival, horizon, stars = 0.9935, night })`
  - With default options, pixel-identical to Refocus's sky.
  - `arrival`: custom dawn colour for the world — pass `[r, g, b]` (accent or dark base), `[topRGB, midRGB, lowRGB]`, or `{ top, mid, low, amount }`.
  - `horizon`: warm central/horizon glow — pass `[r, g, b]`, `[r, g, b, strength]`, `{ color, strength }`, or numeric `strength` (`0` disables horizon glow).
  - `stars`: threshold in `(0.9, 1.0)` (default `0.9935`; `0` or `false` hides stars).

---

### `motes.js` — Bokeh-to-Gaussian point sprites & auto-exposure iris

- `MOTE_LIB`: vertex-shader GLSL snippet (place after `head()`).
  - **Already declares** uniforms `uniform vec2 uRes; uniform float uUnit, uMaxPt, uFlux;` and varyings `out vec3 vCol; out float vFocus; out float vNorm;` (**do not redeclare these four uniforms in your vertex shader**).
  - Provides `uint pcg(uint v)`, `float rnd(int id, int k)` in `[0, 1]`, `vec2 cr(a, b, c, d, t)` (Catmull-Rom), and:
    `void mote(vec2 px, float foc, float rFuzzy, float rSharp, vec3 col)`
    - `px`: device-pixel offset from screen centre (`+y` up).
    - `foc`: focus in `[0, 1]` (`0` = soft bokeh disc with bright rim, `1` = crisp Gaussian star).
    - `rFuzzy`, `rSharp`: radii in **reference pixels** (`mote()` multiplies by `uUnit` internally and normalises intensity by `uFlux / (r/uUnit)^2` so total luminous flux is conserved).
    - `col`: linear RGB colour before flux normalisation.
- `PCG_GLSL`: standalone `pcg`, `rnd`, `cr` GLSL string without uniforms/varyings (for non-mote shaders).
- `mote`: raw GLSL string of `void mote(...)` alone.
- `MOTE_FS`: complete `#version 300 es` fragment shader string; pass directly as `prog(vs, MOTE_FS)`. Draw motes with additive blending (`gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, N);`).
- `setMoteUniforms(gl, prog, { res, unit, maxPoint, flux })`: sets `uRes`, `uUnit`, `uMaxPt`, `uFlux`.
- `fluxFor(p, { base = 1.9, drop = 0.90, lo = 0.45, hi = 0.95 } = {})`: Refocus's closing-iris curve `base * (1 - drop * smoothstep(lo, hi, p))`.

---

### `atlas.js` — Precomputed GPU trajectory solver (Mode A)

- `createAtlas(gl, { side = 256, slices = 48, times, sub = 3, init, seed = 20261206, driftGLSL, stepGLSL, uniforms, maxSlices })`
  - Solves `side * side` 2D trajectories into an `RG32F` `TEXTURE_2D_ARRAY` (`slices` layers, `times` array up to 64 or more), 2 slices per frame.
  - **ODE mode (`driftGLSL`):** define `vec2 drift(vec2 x, float t)` (plus any uniforms/helpers). Integrated with Heun's method (`sub` substeps per slice).
  - **Discrete step mode (`stepGLSL`):** define `vec2 step(vec2 x, float t0, float t1, int id, int slice)` (`pcg` and `rnd(id, k)` are available automatically; `step` is safely aliased internally so built-in `step(edge, x)` still works). Heun is skipped.
  - `uniforms`: plain object `{ uComps: tex, uK: 600, uW: 2.5 }` (types and `sampler2D` / `sampler2DArray` units are bound automatically via `gl.getActiveUniform`) or `(gl, solveProg) => void`.
  - Returned object:
    - `tex`: `WebGLTexture` (`TEXTURE_2D_ARRAY`), `side`, `count`, `slices`, `times`.
    - `ready`: slices solved (`0 .. slices - 1`), `done`: boolean (`ready >= slices - 1`), `lim`: `ready / (slices - 1)` in `[0, 1]`.
    - `step(slicesPerFrame = 2)`: advances solver (call at start of `frame()` before `glow.begin()`).
    - `resolve(newUniforms, { times, sub, init, instant } = {})`: updates uniforms/schedule and restarts from slice `0`.
    - `readSlice(i = slices - 1)` -> `Float32Array(count * 2)` on CPU.
    - `bind(prog, unit = 0)`: binds `tex` to `TEXTURE_2D_ARRAY` on `unit` and sets `uAtlas`, `uW`, `uSlices`.
    - `glsl` (and static export `ATLAS_GLSL`): declares `uAtlas`, `uW`, `uSlices` and provides `vec2 atlasSlice(int id, int l)`, `vec2 atlasPos(int id, float slice)` (Catmull-Rom scrub), and `vec2 atlasPosLinear(int id, float slice)` (piecewise linear scrub).

---

### `threads.js` — Hover trajectory threads

- `createThreads(gl, atlas, { subd = 3, max = 250, fromColor = [0.28, 0.38, 1], toColor = [1, 0.74, 0.32], stride = 3, linear = false } = {})`
  - `pick(ux, uy, radius = 0.11, max = 250, sliceData)` -> picks motes near world-space `(ux, uy)` from final slice (auto-read & cached once `atlas.done`) and returns `count`.
  - `draw({ alpha = 1, res, scale, unit, par = [0, 0], fromColor, toColor })`: draws smooth additive trajectories across all slices.
  - `count`, `setSlice(float32Array)`, `clear()`.

---

### `spark.js` — Spring-damped protagonist & secondary bead handle

- `createSpark(canvas = '#c', opts = {})`
  - Options:
    - `axis`: `'y'` (default: `x = 0.5`, `y0 = 0.885` -> `y1 = 0.5`), `'x'` (`y = 0.885`, `x0 = 0.14` -> `x1 = 0.86`), or `'xy'` (free 2D point over `[minX..maxX] × [minY..maxY]`, mapped by `path: p => [nx, ny]` for `set(p)` / autoplay).
    - `k = 70`, `damping = 0.55`, `hop` (idle hop after 7 s near `p = 0`), `fade` (`0.9` at centre `y1 = 0.5`, `0` otherwise; pass `fade: 0` to keep full brightness at `p = 1`), `intensity = 1`, `streak = 0.7`, `size = 190`, `param = 'p'`, `onDown`, `onUp`.
  - Keyboard: Arrows / PageUp / PageDown step `0.04` (`0.15` with Shift), `Home` (`0`), `End` (`1`), `Space` / `Enter` (9 s autoplay; cuts in reduced motion). Updates `aria-valuenow` on `canvas`.
  - Methods & getters:
    - `step(dt, { lim = 1, now, reduced, still })` -> clamped `p` in `[0, lim]`.
    - `set(p, optionalXY)` -> snaps instantly with zero velocity.
    - `draw(gl, { res, unit, time, intensity, dim, size, streak })`.
    - `world(W, H, scale)` -> `[wx, wy]` in world units (`+y` up).
    - `p` (clamped `[0, lim]`), `raw` (spring value with overshoot), `pT`, `v`, `x`, `y` (CSS fractions `[0, 1]`), `dragging`, `lastTouch`.
- `createBead(canvas = '#c', opts = {})`
  - Secondary handle preset: left edge `x = 0.08`, `y0 = 0.80 .. y1 = 0.30`, `[` and `]` keys, `intensity: 0.5`, `streak: 0`, `hop: false`, `fade: 0`, reads `?q=`. Pointer routing on `canvas` is coordinated automatically so dragging near `x = 0.08` moves only the bead and dragging elsewhere moves only the primary spark.

---

### `captions.js` — Polite single-line captions

- `createCaptions(elOrLines, maybeLines)` -> callable `say(key)` (also `{ say, el, key }`)
  - Pass `createCaptions('#cap', { a: '...', b: '...' })` or `createCaptions({ a: '...' })`.
  - `say(key)` fades out current line (`1.4 s` CSS transition), waits `900 ms`, sets text (`lines[key] ?? key`), and fades in to `.88` opacity (`say('')` clears).

---

### `lens.js` — Pointer parallax & depth-of-field offset

- `createLens(canvas = '#c', { rate = 3, reduced } = {})` -> `{ par, step(dt), world(W, H, scale), ptr }`
  - `step(dt)` eases `par` (`[px, py]` in `[-1, 1]`) at `3 / s` (`[0, 0]` on pointer leave or reduced motion).
  - `world(W, H, scale)` returns cursor `[wx, wy]` in world coordinates or `null`.
- `LENS_GLSL`: `vec2 lens(vec2 pos, float z, float foc, float scale, vec2 par, float unit)` (`pos * scale + par * z * (1. - foc) * unit * 30.`).

---

### `page.js` — Frame loop, URL params, `#codex`, CSS & test hook

- `runPage({ frame, spark, spark2, atlas, ready, set, set2, p, q, back = '../index.html', codex, extra })` -> `window.sketch`
  - Injects Refocus's shared CSS (`canvas`, `#cap`, `#back`, `#nogl`, and `#codex` modal toggled by `?` / closed by `Escape`). Creates `#back`, `#cap`, `#nogl` if absent in HTML.
  - Reads `?p=`, `?q=`, `?fast` (16 ms timer instead of `requestAnimationFrame`), and `?still` (freezes `time` at `0`). Caps `dt` at `0.05` s.
  - Calls `frame({ now, dt, time, still, fast })` every frame.
  - Exposes `window.sketch` with live getters: `{ get ready(), get p(), set(p) }` (plus `set2(q)` and `get q()` when `spark2` or `set2` is given). `ready` defaults to `atlas.done` if `atlas` is given, `ready()` if a function/Promise is given, or `true`.

---

## Minimal Mode B page (`kit/example.html`)

Copied verbatim from [`example.html`](./example.html). Inside a chapter `sketches/divine/<track>/<slug>.html`, change `./` imports to `../kit/`.

```html
<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Kit example: closed-form cloud</title>
</head><body>
<canvas id="c" tabindex="0" role="slider" aria-label="Focus" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></canvas>
<details id="codex" hidden><summary>Codex · exact</summary>Each mote follows the rectified-flow path <code>x(p) = (1 − p) z + p x₁</code> from standard normal static <code>z</code> to a three-ring astrolabe <code>x₁</code>.</details>
<script type="module">
import { createGL, head, prog, smoothstep } from './gl.js';
import { createGlow } from './glow.js';
import { createSky } from './sky.js';
import { MOTE_LIB, MOTE_FS, fluxFor, setMoteUniforms } from './motes.js';
import { createSpark } from './spark.js';
import { createCaptions } from './captions.js';
import { createLens, LENS_GLSL } from './lens.js';
import { runPage } from './page.js';

const { gl, canvas, coarse, reduced, maxPoint } = createGL('#c');
const N = coarse ? 36864 : 65536;
const glow = createGlow(gl, { coarse }), sky = createSky(gl);
const spark = createSpark(canvas), lens = createLens(canvas, { reduced });
const say = createCaptions({ a: 'Static before structure.', b: 'The rings begin to gather.', c: 'Every grain finds its orbit.' });

const moteP = prog(head() + MOTE_LIB + LENS_GLSL + `
uniform float uP, uTime, uScale; uniform vec2 uPar;
void main(){
  int id=gl_VertexID; float h0=rnd(id,0),h1=rnd(id,1),h2=rnd(id,2),h3=rnd(id,3),h4=rnd(id,4),h5=rnd(id,5);
  vec2 z0=sqrt(-2.*log(max(1e-6,h0)))*vec2(cos(6.283185*h1),sin(6.283185*h1))*.72;
  int ring=id%3; float rad=ring==0?.86:(ring==1?.52:.16), ang=6.283185*h2+float(ring)*1.05;
  vec2 x1=rad*vec2(cos(ang),sin(ang))+0.018*z0, pos=mix(z0,x1,uP);
  float foc=smoothstep(.42+.08*h3,.92+.04*h3,uP);
  vec3 dawn=ring==0?vec3(1.,.62,.18):(ring==1?vec3(.22,.56,1.):vec3(1.,.86,.58)*1.5);
  vec3 col=mix(mix(vec3(.12,.15,.44),vec3(.34,.18,.54),h4),dawn,smoothstep(.45,.92,uP))*(.85+.3*h3);
  mote(lens(pos,h3*2.-1.,foc,uScale,uPar,uUnit),foc,10.+22.*h5*h5,1.5+2.0*h4*h4,col);
}`, MOTE_FS);

runPage({ spark, frame({ dt, time, still }) {
  const p = spark.step(dt, { reduced, still }), par = lens.step(dt);
  const { res, scale, unit } = glow.begin();
  say(p < .15 ? 'a' : p < .82 ? 'b' : 'c');
  sky.draw({ p, time, unit, res });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(moteP);
  setMoteUniforms(gl, moteP, { res, unit, maxPoint, flux: fluxFor(p) });
  gl.uniform1f(moteP.u('uP'), p); gl.uniform1f(moteP.u('uTime'), time);
  gl.uniform1f(moteP.u('uScale'), scale); gl.uniform2f(moteP.u('uPar'), par[0], par[1]);
  gl.drawArrays(gl.POINTS, 0, N);
  spark.draw(gl, { res, unit, time });
  const f = smoothstep(.5, .95, p);
  glow.finish({ bloom: .55 + .25 * f, rays: .04 + .9 * f * f, grain: (reduced || still) ? 0 : .035, time });
}});
</script></body></html>
```
