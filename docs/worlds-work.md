# Eight worlds: the work, in packages

6 December 2026. This is how [worlds-plan.md](worlds-plan.md) gets built.
The work is cut into **packages** that a cheaper model can pick up alone,
build to a written spec, check itself, and report on. The lead does one
**final review** at the end, not a review per frame. Everything an agent needs
is in this file, its package's spec, and the kit.

If you are an agent given a package ID: read this whole file, then your spec,
then `sketches/divine/kit/README.md` (once the kit exists). Do not read the
other specs unless yours points to one.

## 1. The packages

A package is **done** when its page (or data) and its report both exist and
its self-check passes (section 4). A package may start when every package it
depends on is done. Packages with the same dependencies can run in parallel:
they never touch the same files.

| ID | Package | Spec | Output | Depends on |
| --- | --- | --- | --- | --- |
| K0 | The kit, with Refocus rebuilt on it at parity | [K0](../sketches/divine/specs/K0-kit.md) | `sketches/divine/kit/`, `sketches/divine/refocus-kit.html`, `sketches/divine/index.html` | none |
| X1 | Node training toolkit and the small trained models | [data](../sketches/divine/specs/data.md#x1) | `sketches/divine/data/train/`, `sketches/divine/data/*.json` | none |
| X2 | GloVe word vectors, cut down | [data](../sketches/divine/specs/data.md#x2) | `sketches/divine/data/glove-*.bin` | **blocked: needs the user's OK to download** |
| X3 | Real model data: attention, logit lens, continuations | [data](../sketches/divine/specs/data.md#x3) | `sketches/divine/data/gpt2-*.json` | **blocked: needs the user's decision on tooling** |
| D1–D5 | Diffusion: The Hour Before Dawn | [diffusion](../sketches/divine/specs/diffusion.md) | `sketches/divine/diffusion/<slug>.html` | K0 |
| L1–L5 | Linear algebra: The Glass Sky | [linear-algebra](../sketches/divine/specs/linear-algebra.md) | `sketches/divine/linear-algebra/<slug>.html` | K0 |
| C1–C6 | Calculus: The Observatory | [calculus](../sketches/divine/specs/calculus.md) | `sketches/divine/calculus/<slug>.html` | K0 |
| O1–O4 | Optimisation: The Fireflies' Mountain | [optimisation](../sketches/divine/specs/optimisation.md) | `sketches/divine/optimisation/<slug>.html` | K0 |
| P1–P5 | Probability: The Long Exposure | [probability](../sketches/divine/specs/probability.md) | `sketches/divine/probability/<slug>.html` | K0 |
| M1–M6 | Classical ML: The Gallery | [classical-ml](../sketches/divine/specs/classical-ml.md) | `sketches/divine/classical-ml/<slug>.html` | K0 |
| N1–N7 | Deep learning: The Dive | [deep-learning](../sketches/divine/specs/deep-learning.md) | `sketches/divine/deep-learning/<slug>.html` | K0; N6, N7 also X1 |
| T1–T8 | LLMs: The Library of Light | [llms](../sketches/divine/specs/llms.md) | `sketches/divine/llms/<slug>.html` | K0; T2 also X2; T3, T5, T7 also X3; T6 also X1 |
| H1 | Home and the atlas | [home](../sketches/divine/specs/home.md) | `sketches/divine/home.html`, `sketches/divine/atlas.html` | K0, D3 |
| R | Final review | section 6 of this file | `sketches/divine/reports/R-review.md` | everything else |

Each world's spec lists its chapters with their own IDs (D1 is
`forward-noising`, and so on). The order inside a world does not matter: the
flagship is marked, but nothing waits for it.

**Running the work.** Start K0 and X1 together. When K0 is done, every
package that needs only K0 can start, as many at once as the machine and the
budget allow (a sensible batch is one world at a time, five or six agents).
X2 and X3 wait for the user; their chapters wait for them.

## 2. Rules for every agent

1. **Your files only.** Write only the files your package names, plus
   `sketches/divine/reports/<ID>.md` and screenshots in
   `sketches/divine/reports/shots/` (not committed). Never edit the kit, another
   package's page, `src/`, `docs/`, or anything else. If the kit lacks
   something, add it inside your own page; if it is wrong, say so in the
   report.
2. **No git.** No commits, no stash, no reset, no checkout, no branch. The
   working tree holds other people's uncommitted work.
3. **No installs and no downloads** unless your spec says so. Everything runs
   on Node 26, the repo's existing dev dependencies, and the installed Chrome.
4. **Exact maths.** Implement the formulas in your spec exactly, with its
   constants. If one seems wrong, do not quietly change it: implement it,
   then write the problem and your proposed fix in the report.
5. **Stay inside the spec.** Its "out of scope" list is binding. No extra
   features, no UI chrome (no buttons, sliders, panels, legends) beyond what
   the spec names. The spark and the captions are the interface.
6. **Finish.** Build, self-check, look at your own frames against the spec's
   acceptance list, fix, and report. Do not stop at the first frame that
   renders.

## 3. The page contract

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

## 4. The self-check

```
node sketches/divine/tools/shot.mjs sketches/divine/<track>/<slug>.html sketches/divine/reports/shots/<ID> --p=<the spec's acceptance values>
node sketches/divine/tools/shot.mjs sketches/divine/<track>/<slug>.html sketches/divine/reports/shots/<ID>-phone --p=<same> --mobile
```

It serves the repo over http, opens headless Chrome on the real GPU, waits for
`window.sketch.ready`, writes one PNG per value of the spark, and exits 1 on
any console error, failed request or missing WebGL 2. Then **look at every
PNG** (read the image files) and check each item on the spec's acceptance
list. A frame that is all black, all white, or shows nothing the spec names
is a failure, whatever the exit code says. Repeat until the list holds.

Also check, by reading your own code against the spec: every formula and
constant, the caption text, the keyboard keys, reduced motion, and the hook.

## 5. The report

`sketches/divine/reports/<ID>.md`, short:

```
# <ID> <slug>: done | done with problems | blocked
Page: <path>
Self-check: <the two commands> -> exit codes
Frames: <one line per acceptance item: holds / does not hold, and why>
Maths: <where each spec formula lives in the code (function names)>
Deviations: <anything you did differently from the spec, and why>
Problems for the lead: <spec errors, kit gaps, anything you could not do>
Frame time: <ms per frame at 1280x800, measured with ?fast off if you can>
```

## 6. The final review (package R)

The lead, or the user, once everything else is done:

1. Run every page's self-check again from a clean server. All exit 0.
2. Look at every page by hand in a browser: drag the spark through the whole
   range, slowly and fast, on a laptop and a phone (and a projector once per
   world).
3. Judge against the bar in [art-direction.md](art-direction.md) section 3:
   one focal point, value structure, the authored moment with anticipation and
   a hold, the spark with weight, vastness, the mind changing, the colour
   script, restraint, truth, the screenshot test.
4. Check the maths in each page's code against its spec and the tag in its
   codex.
5. Check sameness across worlds: if two read alike, one is redesigned.
6. Read every report's "Problems for the lead" and settle each.
7. Write `reports/R-review.md`: per page, pass or a fix list. Fix lists go
   back to a new agent with the same package ID and the list as its brief.

## 7. The spec template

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
