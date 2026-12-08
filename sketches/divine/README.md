# Divine sketches

The eight worlds as standalone pages: one HTML page per chapter, on a shared
raw-WebGL 2 kit, no build step. They are the design reference for the site's
lesson scenes. The plan is [docs/worlds.md](../../docs/worlds.md); the bar is
[docs/art-direction.md](../../docs/art-direction.md); the final review of every
page is [REVIEW.md](REVIEW.md).

```
node sketches/divine/tools/serve.mjs      # then open http://localhost:8123/sketches/divine/
```

| Path | What |
| --- | --- |
| `index.html` | Gallery of every page |
| `home.html`, `atlas.html` | Home and the eight-world sky |
| `refocus.html`, `refocus-kit.html` | The original hero piece, and the same piece rebuilt on the kit (pixel parity) |
| `<track>/<slug>.html` | The 46 chapters |
| `kit/` | The kit; module reference in [kit/README.md](kit/README.md). The site's copy is `src/viz/divine/kit/` |
| `specs/` | The written spec for every chapter (maths, constants, beats, captions, codex, acceptance) |
| `tools/` | `serve.mjs` (static server), `shot.mjs` (headless screenshots on the real GPU), `diff.mjs` (image diff) |

Data files are loaded from `public/data/divine/`, the one copy the site also
uses; the generators are in `scripts/data/`.

## Changing a sketch

A fix to a chapter is made in its sketch first, checked, then carried into the
ported `src/viz/<track>/<slug>/scene.js` (see
[CONTRIBUTING.md](../../CONTRIBUTING.md)). The kit is shared by every page: a
kit change must keep Refocus at parity:

```
node sketches/divine/tools/shot.mjs sketches/divine/refocus.html     /tmp/ref --p=0,0.55,0.75,1 --query=still
node sketches/divine/tools/shot.mjs sketches/divine/refocus-kit.html /tmp/kit --p=0,0.55,0.75,1 --query=still
node sketches/divine/tools/diff.mjs /tmp/ref-p0.png /tmp/kit-p0.png
```

## The page contract

Every chapter is one HTML page, `sketches/divine/<track>/<slug>.html`, that
imports the kit as ES modules (`<script type="module">`, relative imports such
as `../kit/glow.js`). It must:

- **Load from the static server.** Modules do not load from `file://`. View
  with `node sketches/divine/tools/serve.mjs` and open
  `http://localhost:8123/sketches/divine/`.
- **Expose the test hook:** `window.sketch = { ready, set(p), get p() }`.
  `ready` is `true` once every precomputation (atlas, data) is finished;
  `set(p)` puts the spark at `p` in [0, 1] instantly, with no spring.
- **Read the URL:** `?p=0.4` starts the spark there; `?fast` swaps
  `requestAnimationFrame` for a 16 ms timer (headless and throttled panes);
  `?still` freezes time at 0 and turns grain off (for comparisons).
- **One spark.** Drag (pointer events, `touch-action: none`), keyboard
  parity (arrows step 0.04, Shift for 0.15, Home, End, Space or Enter plays
  through in 9 s), the canvas is `role="slider"` with `aria-valuenow`, the
  idle hop after 7 s near the start (from the kit). Some specs add a second
  handle; none add more.
- **Captions** in one `aria-live="polite"` element, one line at a time, with
  the kit's fades. Lines come from the spec, word for word.
- **Reduced motion** (`prefers-reduced-motion`): the spark follows with no
  spring, drift and grain stop, any timed play cuts between held states.
- **Phones:** a coarse pointer or a short side under 520 px uses the spec's
  phone mote count and a device pixel ratio of at most 1.5; nothing important
  sits under the bottom 15% where thumbs and captions are.
- **No WebGL 2 or float targets:** show the kit's fallback message.
- **A back link** to `../index.html`, styled as in Refocus.
- **Budgets:** 60 fps on this machine at 1280×800; textures under about
  30 MB; any data file under 2 MB unless the spec allows more.
- **The codex line.** The page has a hidden `<details id="codex">` (opened by
  the `?` key) holding the spec's codex text: the claim, the exact maths in
  one or two sentences, and the tag (exact, analogue or plain).

## The self-check

```
node sketches/divine/tools/shot.mjs sketches/divine/<track>/<slug>.html <out-prefix> --p=<the spec's acceptance values>
node sketches/divine/tools/shot.mjs sketches/divine/<track>/<slug>.html <out-prefix>-phone --p=<same> --mobile
```

It serves the repo over http, opens headless Chrome on the real GPU, waits for
`window.sketch.ready`, writes one PNG per value of the spark, and exits 1 on
any console error, failed request or missing WebGL 2. Then **look at every
PNG** and check each item on the spec's acceptance list: a frame that is all
black, all white, or shows nothing the spec names is a failure, whatever the
exit code says.

## The spec template

Every chapter card in the specs has these fields. They are the contract.

- **ID, slug, file, depends on, flagship or not, tag.**
- **Idea:** the scene in two or three sentences.
- **Maths:** every formula with every constant; units of the scene (the
  kit's world units: the picture fills about ±1 on the short axis).
- **Layout:** where things sit on a 16:10 landscape screen and on a phone.
- **The spark:** what `p` in [0, 1] controls, the exact map from `p` to the
  quantity, and where the spark sits on screen.
- **Beats:** the moment, as timed or `p`-keyed events: anticipation, the event,
  the hold.
- **Light and colour:** mote count (laptop and phone), the mode, the dusk and
  arrival colours, what glows and what stays dark.
- **Captions:** the lines, word for word, and the `p` or event that shows each.
- **Codex:** the text for the `?` panel.
- **Acceptance:** the `p` values for the self-check and what each frame must
  show.
- **Out of scope.**
