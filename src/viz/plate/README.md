# The plate kit

Everything a plate needs, for agents building pieces in `sketches/plates/`.
Read `docs/plates-direction.md` first: it is the bar. Look at the reference
plate `~/lemo-opuscar/styles/engraving/demo/stills/styleframe.jpg` (the
honeybee) before you draw anything: that is the finish we are matching.
Working examples: `test3d.html` (3D, in this directory) and
`~/lemo-opuscar/styles/engraving/demo/example/index.html` (2D engine, outside this repo).

## Files

| File | What |
| --- | --- |
| `engine/` | Lemo-Opuscar's 2D engraving engine (MIT). Do not edit. API below. |
| `sheet.js` | The page shell: paper, plate mark, world fit, loop, captions, codex, test hook. |
| `pull.js` | The reader's hand: a surveyor's mark dragged along a path or freely. |
| `burin3d.js` | 3D specimens as engraving, on three.js (hatch lines from line fields, outlines, shadow, wash, stipple). |
| `fonts.css` | Bodoni Moda, Pinyon Script, EB Garamond (OFL): the canvas lettering only. Site pages use Fraunces and Source Serif 4 (`src/app/(site)/fonts.ts`). |

## Page skeleton

```html
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>…</title><link rel="stylesheet" href="fonts.css">
<script type="importmap">{ "imports": { "three": "/node_modules/three/build/three.module.js" } }</script>
</head><body><script type="module">
import { createSheet, PIGMENT, ROMAN } from './sheet.js';
import { createPull } from './pull.js';
import { B, engraveShape, Wash, engraveText, writeScript, roundelFrame, leader, borderInk } from './engine/index.js';
const sheet = await createSheet({ gl: false, codex: '…', build(L) { /* make inks for L.W × L.H */ }, draw(ctx, t, L) { /* world units */ return busy; } });
…
sheet.hook({ set: p => pull.set(p), get: () => pull.value });
sheet.ready();
</script></body></html>
```

- **World:** 1920×1080 landscape; 1080×1920 portrait when the viewport is
  narrower than 0.8 aspect (phones). `L.plate = [x0, y0, x1, y1]` is the plate
  mark; draw a ruled border just inside it with `borderInk`. Lay out both
  orientations; `build(L)` reruns when the orientation flips.
- **Clock:** `t` in `draw` is the cutting clock (seconds since `sheet.restart()`);
  it is 1e4 (finished) under reduced motion and `?still`. Return `true` while
  anything is still being cut, so the loop keeps drawing; otherwise it sleeps
  until `sheet.invalidate()` (the pull invalidates for you when it moves).
- **Layers:** `#paper` (static), `#gl` (3D, optional), `#ink` (your 2D drawing).
  Both upper layers multiply, so white is invisible and ink is ink.
- **Captions:** `sheet.caption(text)` writes a line at the bottom, left to right.
- **Codex:** the `codex` HTML becomes *Explanation of the Plate*, opened with `?`.
- **Test hook:** `window.sketch = { ready, set(p), p }` via `sheet.hook` and
  `sheet.ready()`. `set(p)` must put the main pull at `p` instantly.

## The 2D engine (Lemo-Opuscar, `engine/`)

- `B.shape(svgPath, B.xf(x, y, scale, rot))` → `{ polys, lines, path }` in world units.
- `new B.Ink()`; `ink.group(name)`; then draw into it:
  `B.outline(ink, ring, { w, light })`, `B.stroke(ink, pts, w)`,
  `B.hatch(ink, polys, { angle, spacing, tone, thr, wMax, bend, excl })`,
  `B.engraveTone(ink, polys, { tone, angle, spacing })` (three passes),
  `B.contourHatch(ink, polys, { spacing, tone })`, `B.stipple(ink, polys, { density, tone, r })`.
- Tone fields: `B.formTone(polys, { light })` (any shape lit as a pillow),
  `B.sphereTone`, `B.cylTone`, `B.linTone`, `B.blobTone`, combine with `B.addT`, `B.maxT`, `B.mulT`.
- `engraveShape(svgPath, { at, light, spacing, style: 'hatch' | 'contour', ink, g })`:
  outline plus three hatch passes in groups `${g}ol`, `${g}h1`, `${g}h2`, `${g}h3`.
- Cutting order: `ink.schedule(groups, t0, t1, { conc })` then `ink.build()`;
  `ink.draw(ctx, t)` draws what is cut by `t`. `ink.instant(group)` for a
  finished group. A changed figure = a new Ink scheduled from the current time
  (burnish and re-cut); while the hand is moving use wider spacing (trial
  proof) and recut finer when it rests.
- Lettering: `engraveText(ctx, str, x, y, { size, weight: 600, track: 0.14, italic, align, p })`
  (cut glyph by glyph as `p` goes 0→1), `writeScript(ctx, str, x, y, { size, p })`.
- `roundelFrame(ctx, x, y, r, { p })`, `leader(ctx, from, to, { p, num })`.
- `new Wash()`; `w.add({ path, polys, color: PIGMENT[track], origin, t0, dur, alpha })`;
  `w.draw(ctx, t)` before the ink.

Performance: building an Ink is the cost (hatching thousands of lines). Build
once per state; never rebuild every frame for a whole plate. Rebuild only the
region that changed, and only when the pull value has moved enough.

## The 3D burin (`burin3d.js`)

See the header comment of `burin3d.js` for the full API. In short:
`createSheet({ gl: true })`, `const burin = createBurin(sheet)`, build meshes
with `burin.material({ planes | uv | glsl, period, wash, washAlpha, wMax, thr, toneGLSL })`,
`burin.view(camera, [x, y, w, h])` for each figure (plate-world rect; `circle: true`
for a roundel), `burin.shadow({ center, radius })` + `burin.catcher(size, y)` for a
hatched cast shadow, `burin.stipple(xyz)` for point clouds, `burin.project(p, view)`
→ plate-world point for leaders, and `burin.render()` inside `draw`.

Line spacing is in OBJECT units: pick `period` so a figure has roughly 120–200
lines across its height on screen. A deformation by the model matrix spreads or
crowds the lines with the surface (conserved ink).

## Self-check

```
node tools/shot.mjs src/viz/plate/test3d.html <out-dir>/<id> --p=0.5
node tools/shot.mjs sketches/plates/<page>.html sketches/plates/reports/shots/<id> --p=0,0.5,1
node tools/shot.mjs sketches/plates/<page>.html sketches/plates/reports/shots/<id>-phone --p=0,0.5,1 --mobile
```

The first line is the kit's own smoke test (the 3D specimen must engrave with a
clean console and a frame-time median under 16 ms). The last two shoot the PoC
heroes in `sketches/plates/`.

Exit 0, then READ every PNG and check it against your spec and the anti-slop
checklist in `docs/plates-direction.md` section 10.

## Container mode, debug hooks and the pull API (9 Dec 2026)

- `createSheet({ host })` mounts the layers inside `host` (found by `data-layer="paper|gl|ink|cap|nogl|codex"`,
  never by global id), scopes its CSS to `.sheet-host`, sizes from the host through a `ResizeObserver`, and
  makes `toWorld` / `toScreen` relative to the ink canvas. `stop()` disconnects and removes the style when the
  last sheet using it stops. Without `host` the sheet is fullscreen, as the sketches expect.
- `window.sketch` and PlateStage's frame log `window.__ft` exist outside production, or with `?debug`.
- Pull: `opts.valueText(p)` sets `aria-valuetext`; `setPath(fn)` and `onFreeDrag = fn` throw on a non-function.
  `?p=` overrides the lesson's `?step=` on load (the pull's first change report then moves the lesson): accepted, F6.
