# K0: the kit, with Refocus rebuilt on it

Read [docs/worlds-work.md](../../../docs/worlds-work.md) first. This package has
no dependencies, and every chapter depends on it, so its API is the contract
for forty-odd later pages. Make it small, plain and documented.

## What to build

1. `sketches/divine/kit/`: plain ES modules, no build step, no dependencies,
   raw WebGL 2. Each module is a set of functions and GLSL strings taken from
   [refocus.html](../refocus.html), generalised only as far as this spec says.
2. `sketches/divine/kit/README.md`: the API (every export, its arguments,
   an example), the page contract helpers, and a 40-line minimal page that
   uses glow, sky, motes, spark and captions with a mode B (closed form)
   cloud. Later agents learn the kit from this file alone.
3. `sketches/divine/kit/example.html`: that minimal page, working.
4. `sketches/divine/refocus-kit.html`: Refocus rebuilt on the kit, at
   parity (below). `refocus.html` itself stays as it is, except for one
   addition: the `?still` parameter (time frozen at 0, grain off, idle hop
   off, mote drift off), which the parity test needs. Add `?still` to both.
5. `sketches/divine/tools/diff.mjs`: compares two PNGs and prints the mean
   absolute difference per channel (0 to 255) and the share of pixels that
   differ by more than 8. Decode the PNGs inside headless Chrome with Playwright
   (`createImageBitmap` on a canvas), since there are no image libraries.
6. `sketches/divine/index.html`: a plain gallery page in Refocus's type and
   colours, listing every page of the plan by world, linking each
   `<track>/<slug>.html` (a link may 404 until its package is done) plus
   Refocus, home and atlas. Slugs are in the world specs.

## Modules

Names and responsibilities are fixed; exact signatures are yours, documented
in the README.

| Module | Holds | From Refocus |
| --- | --- | --- |
| `gl.js` | `createGL(canvas)` returning `{ gl, coarse, reduced, params, maxPoint }` or showing the fallback and throwing; `prog(vs, fs)` with the cached `p.u(name)`; `tex2D`, `target` (RGBA16F with framebuffer), `bindTex`; `FS_VS` (the full-screen triangle); `head(defines)` for the GLSL header; `mulberry(seed)`; `gaussianPairs(n, seed)` (Box-Muller, Refocus's exact code); `smoothstep`, `clamp01` | lines 39–87, 112–114 |
| `glow.js` | `createGlow(gl)`: owns the HDR target and the six-level dual-filter bloom, the rays target, resize with the device-pixel-ratio cap. `begin()` binds the HDR target; `finish(opts)` runs bloom, rays and the composite to the screen. Options, with Refocus's values as defaults: `exposure 1`, `bloom`, `halation .35` (from `bloomUp[3]`), `rays` gain, `raysCentre [.5,.5]`, `raysThreshold .10`, `aberration .012`, `vignette .72`, `grain .035`, `time` | 276–318, 428–452 |
| `sky.js` | `createSky(gl)` and `draw({ p, time, unit, res, arrival, horizon, stars })`: the dusk-to-dawn sky. `arrival` is the dawn colour set for the world (default Refocus's own), `horizon` the warm glow colour and strength, `stars` the threshold (default .9935). With defaults it is pixel-identical to Refocus's sky | 173–193 |
| `motes.js` | GLSL strings: `MOTE_LIB` (pcg, `rnd(id,k)`, Catmull-Rom `cr`), and a function `void mote(vec2 px, float foc, float rFuzzy, float rSharp, vec3 col)` that sets `gl_Position`, `gl_PointSize`, the flux-normalised colour, focus and norm varyings exactly as Refocus does (uniforms `uRes`, `uUnit`, `uMaxPt`, `uFlux`); `MOTE_FS` (bokeh disc to Gaussian). A chapter writes its own vertex shader `main()` that computes position, focus and colour and calls `mote(...)`. Also the iris: `fluxFor(p)` with Refocus's curve as default | 195–239, 417 |
| `atlas.js` | `createAtlas(gl, { side, slices, init, driftGLSL, uniforms, times, sub })`: the GPU solver generalised. The chapter gives a GLSL `vec2 drift(vec2 x, float t)` (and any uniforms or textures it needs); the module integrates with Heun's method, `sub` steps per slice, two slices a frame, into an RG32F texture array. Instead of `driftGLSL` a chapter may give `stepGLSL`, a whole step `vec2 step(vec2 x, float t0, float t1, int id, int slice)` (for DDIM, stochastic samplers with seeded noise, or anything not an ODE), and then Heun is skipped. `times` may have any length up to 64; `resolve(newUniforms)` restarts the solve from slice 0 (for a pull that changes the maths, such as the guidance weight). Exposes `tex`, `ready` (slices done), `done`, `readSlice(i)` (CPU Float32Array), and the GLSL `atlasPos(id, slice)` with Catmull-Rom scrub and `atlasPosLinear(id, slice)` (straight segments, for honest few-step samplers). Refocus's solver becomes one use of it | 116–170, 356–364 |
| `threads.js` | `createThreads(gl, atlas)`: `pick(x, y, radius, max)` from a CPU slice, `draw(...)` as Refocus does, with the colour ramp as an option | 241–258, 365–369, 412–415 |
| `spark.js` | `createSpark(canvas, opts)`: the handle. State `p`, target `pT`, velocity, dragging; spring `k 70`, damping ratio `.55`; the idle hop; drag on a vertical track (Refocus's `y0 .885`, `y1 .5` of the height, as options) or a horizontal one or a free 2D point (an option: `axis: 'y' \| 'x' \| 'xy'`); keyboard parity; `aria-valuenow`; autoplay over 9 s; `lim` (the most the spark may show, for unfinished atlases); `draw(gl, ...)` with Refocus's star-and-streak shader and stretch | 260–274, 321–346, 384–391, 420–425 |
| `captions.js` | `createCaptions(el, lines)` and `say(key)`: Refocus's fade timing (900 ms out, 1.4 s in) | 348–352 |
| `lens.js` | Pointer parallax `par` with Refocus's easing (rate 3 per second), and the per-mote depth formula in GLSL | 332–337, 390, 220 |
| `page.js` | `runPage({ frame, ready })`: the frame loop with `?fast`, `?still`, `dt` capped at 50 ms; sets `window.sketch = { ready, set, p }`; wires `?p=`; the `?` key opening `#codex`; the fallback message; the shared CSS (inject a `<style>` with Refocus's canvas, caption, back link and fallback rules, plus a `#codex` panel in the same type) | 7–27, 371–378, 454–456 |

Keep every number of Refocus as a default. Do not "improve" the look: the
point is that later pages inherit exactly what the user approved.

## Parity

`refocus-kit.html` must match `refocus.html` frame for frame:

```
node sketches/divine/tools/shot.mjs sketches/divine/refocus.html       sketches/divine/reports/shots/K0-ref --p=0,0.55,0.75,1 --query=still
node sketches/divine/tools/shot.mjs sketches/divine/refocus-kit.html   sketches/divine/reports/shots/K0-kit --p=0,0.55,0.75,1 --query=still
node sketches/divine/tools/diff.mjs sketches/divine/reports/shots/K0-ref-p0.png sketches/divine/reports/shots/K0-kit-p0.png
(and for the other three values)
```

Pass: mean absolute difference under 1.0 in every channel and under 0.5% of
pixels differing by more than 8, at all four values, at 1280×800 and with
`--mobile`. Also by hand: the hover threads appear at `p = 1` and the
keyboard works. Captions and the back link must be identical.

`refocus-kit.html` exposes `window.sketch` (with `ready` true when the atlas
is solved). Keep `window.refocus` too, as an alias, so old links keep working.

## Acceptance

- Parity passes as above; the report gives the eight numbers.
- `example.html` passes its self-check at `p = 0, 0.5, 1` and shows a cloud
  that focuses as `p` rises.
- The README's minimal page is copied from `example.html` and runs.
- `index.html` lists all 46 chapter slugs under their worlds, with the
  flagships marked, and links resolve for Refocus and the kit example.
- No module over about 250 lines; the kit together under 40 KiB before gzip
  if possible (report the size).

## Out of scope

New visual features, sound, a build step, TypeScript, three.js, changes to
`src/`. Mode C (live simulation) helpers are not needed yet: chapters that
need a ping-pong simulation write their own on top of `gl.js`, and the final
review decides what to lift into the kit.
