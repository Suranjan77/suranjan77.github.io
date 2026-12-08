# Hero pieces: specs

Four plates and a site mock, built to judge the Atlas of Plates direction
before anything goes into the site. Each is a package for one agent.

**Before you start, read:** `docs/plates-direction.md` (the bar, the grammar,
the anti-slop checklist), `sketches/plates/kit/README.md` (the kit), the
header of `sketches/plates/kit/burin3d.js` if your piece is 3D, and look at
`C:/Users/suran/lemo-opuscar/styles/engraving/demo/stills/styleframe.jpg` (the
finish to match) and `sketches/plates/reports/shots/test3d-p1.png` (what the 3D
burin does today).

## Rules for every agent

1. **Your files only.** Write only the files your package names, your report
   `sketches/plates/reports/<ID>.md`, and PNGs in `sketches/plates/reports/shots/`.
   Never edit `sketches/plates/kit/`, `src/`, `docs/`, another package's files,
   or anything else. If the kit lacks something, add it inside your own page; if
   the kit is wrong, say so in your report with the fix you would make.
2. **No git, no installs, no downloads.** Node, the repo's dev dependencies,
   three.js from `/node_modules/three/build/three.module.js`, and installed
   Chrome are all you need.
3. **Exact maths** where the spec gives it. If a formula looks wrong, implement
   it, then say so in the report.
4. **No UI chrome** beyond what the spec names: no buttons, sliders, panels,
   legends, tooltips. The pull mark, lettering on the plate, the caption and
   the codex are the interface.
5. **Finish.** Build, run the self-check (kit README), READ every PNG, compare
   with the honeybee plate and the anti-slop checklist, fix, repeat. Do not stop
   at the first frame that renders. Aim: someone could bind this plate into the
   same book as the honeybee.
6. **Performance:** under 16 ms a frame at 1280×800 while the pull moves (log
   it in the report); phones (`--mobile`) must render the portrait layout.

## Report (`sketches/plates/reports/<ID>.md`)

```
# <ID> <page>: done | done with problems | blocked
Self-check: <commands> -> exit codes
Frames: <one line per acceptance item: holds / does not hold, and why>
Maths: <where each formula lives in the code>
Frame time: <ms while pulling, 1280x800; how measured>
Kit problems: <anything wrong or missing in the kit, with the fix you'd make>
Deviations: <anything you did differently from the spec, and why>
```

---

## HF — Frontispiece: *From Noise to Meaning* (2D) — `sketches/plates/frontispiece.html`

The title plate of the atlas. **Subject:** the cross-section of a chambered
nautilus shell (a logarithmic spiral, r = a·e^(bθ) with b = ln(φ)/(π/2)·0.55 or
any b that reads as a nautilus; septa as curved walls between chambers). It is
the classic natural-history subject and an exact mathematical object.

**What happens.** At rest the plate shows the title lettering and, where the
shell will be, a field of N stipple dots of pure Gaussian noise. The reader
pulls a mark along an engraved ruler at the foot of the plate, marked
`t = 1` (left) … `t = 0` (right), like a printed scale with ticks. As the pull
moves from 1 to 0, every dot moves along the **exact probability-flow ODE** of
a variance-preserving diffusion whose data distribution is the empirical set of
M target dots that make up the shell's stipple (dots placed by `B.stipple`-style
density following a tone field of the shell). For the empirical distribution
the score is exact:

- `x_t = α_t x_0 + σ_t ε`, cosine schedule `α_t = cos(πt/2)`, `σ_t = sin(πt/2)`.
- `p_t(x) = (1/M) Σ_i N(x; α_t y_i, σ_t² I)`, so
  `∇log p_t(x) = Σ_i w_i(x) (α_t y_i − x)/σ_t²`, `w_i = softmax_i(−|x − α_t y_i|²/(2σ_t²))`.
- PF-ODE: `dx/dt = f(t)x − ½ g(t)² ∇log p_t(x)` with `f = d log α/dt`,
  `g² = dσ²/dt − 2 f σ²`. Integrate from t = 1 to t = 0.001 with ≥ 60 steps
  (Heun), **precomputed once** at load for all dots (store positions per step;
  interpolate between steps for any pull value). Use world-space coordinates
  scaled so the shell spans about 1.0 units. Choose N, M so precompute stays
  under ~3 s on this machine (e.g. N = 4000 dots, M = 4000 targets; the
  softmax can be restricted to the nearest ~64 targets once σ_t < 0.15 if you
  verify it changes no dot by more than a tenth of a pixel). This is the same
  idea as `sketches/divine/refocus.html` (which you may read for its solver).
- Every dot is a stipple dot in ink (radius ~1.1 world px, slightly varied).
  Nothing fades: dots only move. The count never changes.

**When the pull reaches t = 0** (p ≥ 0.98), the burin cuts the line work over
the landed stipple: the shell's spiral outline and septa (`B.outline`,
swelling), then contour hatching on the outer whorl and cross-hatching inside
the chambers' shadowed sides (`B.engraveTone` with a `formTone` light from the
upper left), scheduled over ~3 s; then a wash of buff (`PIGMENT.buff`) with a
little burnt sienna (`PIGMENT.optimisation`) blooms on the outer shell only.
If the pull goes back above t = 0.02 the line work and wash are burnished out
at once (removed, not faded) and the stipple flows back.

**Lettering:** `NOISE TO MEANING.` in roman capitals (size ~64, tracking 0.16)
above the shell, cut at load; below it the italic line *An Atlas of the
Mathematics of Artificial Intelligence*; a script note at the lower right,
written when t reaches 0: *from noise, by the exact flow, to meaning*. Running
head inside the border: `THE ATLAS OF PLATES` left, `FRONTISPIECE.` right.
Credits line at the foot, small italic: *del. et sculp. after the method of
the flow* (left) and *Plate engine after Lemo-Opuscar* (right).

**Caption lines** (bottom, one at a time): t > 0.9 → "Pure noise: four thousand
dots, and no picture." ; 0.9–0.3 → "Each dot follows the exact flow of the
data's density." ; 0.3–0.02 → "The shape condenses before the detail."; ≤ 0.02 →
"Noise to meaning. Now the burin cuts what the flow found."

**Codex:** two or three sentences: the claim, the exact maths (empirical-score
PF-ODE, cosine schedule), tag **exact**.

**Portrait (phones):** title at top, shell centred, ruler at the foot, script
note under the shell.

**Acceptance (shots at p = 0, 0.5, 0.9, 1 desktop and phone):** p=0 is
pure noise dots in the shell area, lettering finished; p=0.5 shows a blurred
spiral of dots; p=0.9 the shell readable in stipple; p=1 after ~4 s settle the
full engraved shell with outline, hatching and a wash only on the outer shell.
Pull mark on the ruler. No fades anywhere.

---

## HM — Matrices as transformations (3D) — `sketches/plates/matrices.html`

Plate XXII, linear algebra (pigment madder, `PIGMENT['linear-algebra']`).

**Subject.** A unit cube engraved as a solid specimen standing on the plate,
transformed by a 3×3 matrix A. Fig. 1 (small, upper left): the unit cube as it
is (identity), with the three edge vectors e₁, e₂, e₃ marked by engraved
arrowheads and italic labels *e₁ e₂ e₃*. Fig. 2 (large, centre): the solid
after A, i.e. the cube mesh with model matrix A (use `THREE.Matrix4.set` from
A; recompute normals via the normal matrix, which three does). Its hatch lines
are in object space, so they are **conserved ink**: when det A grows the solid
gets lighter because the same lines spread; when it shrinks they crowd and
darken. Make this visible: use a fixed `period` (do not change it with A).

**States (the pull).** The pull runs along an engraved ruler at the foot,
labelled with the state names in small capitals under ticks. p ∈ [0, 1] moves
through these matrices, interpolating linearly entry by entry between
neighbours (use `src/viz/kit/math/mat3.ts` maths: `det3`, `lerpMat3`, write
your own JS copies since pages cannot import TS):

1. `FIRST STATE · THE CUBE` — I
2. `SECOND STATE · A SHEAR` — [[1, 0.8, 0], [0, 1, 0], [0, 0, 1]]
3. `THIRD STATE · A STRETCH` — [[1.6, 0.4, 0], [0, 1.2, 0], [0, 0, 0.7]]
4. `FOURTH STATE · A TURN` — the stretch then a 35° rotation about the vertical axis
5. `FIFTH STATE · FLATTENED` — [[1, 0.5, 1.5], [0, 1, 1], [0, 0, 0.02]] (det → 0.02)
6. `SIXTH STATE · INSIDE OUT` — diag(1, 1, −1) times the stretch (det < 0)

**Reading.** Under Fig. 2, engraved numerals: `det A = 1.00` updated live
(tabular figures in Bodoni Moda; this is the observer's record, it may change
instantly). The madder wash blooms on the solid when det A < 0 (inside out)
and is burnished away when it returns above 0 (the wash appears via
`setWash` growing alpha over ~0.8 s is acceptable only as a bloom; do not fade
out, remove it at once). Back faces showing through an inside-out solid must
read correctly (use `side: THREE.DoubleSide` and flip normals for det < 0).

**Roundel (Fig. 3, right margin).** A magnified corner of the solid: a second
`burin.view` with `circle: true` and a camera close to the corner A·(1,1,1),
showing the line spacing up close (so the reader sees lines spread or crowd).
Leader from the corner on Fig. 2 (projected with `burin.project`) to the
roundel rim; label `FIG. 3 · ONE CORNER, MAGNIFIED` and an italic note.

**Turning.** Dragging on bare paper (more than 60 css px from the mark) turns
the specimen about the vertical axis within ±50° (`grab: 60, onFreeDrag`). A
guided yaw per state is fine (ease to it when the pull settles). No free turn
on phones.

**Shadow.** `burin.shadow` + `burin.catcher` so the solid casts a hatched
shadow on the paper. The catcher must not show a visible rectangle edge.

**Lettering.** Running head `PART II · LINEAR ALGEBRA` left, `PL. XXII.`
right; title `MATRICES AS TRANSFORMATIONS.`, italic subtitle *What does a
matrix do to space?*; figure labels in small capitals.

**Captions:** one per state (write them: short, present tense, observational,
e.g. "A shear slides each layer over the one below; the volume, and so the
ink, is unchanged.").

**Codex:** what a 3×3 matrix does, det as volume scale, why the lines spread
(conserved ink: object-space lines). Tag **exact** (the hatching density is
exactly 1/|det| per unit volume in the solid's interior directions).

**Acceptance (p = 0, 0.2, 0.4, 0.6, 0.8, 1, desktop and phone):** every state
reads at a glance; the lines visibly spread at the stretch and crowd at the
flattening; madder wash only at the last state; hatched cast shadow present;
roundel shows the corner; outlines heavier on the shadow side; no grey shading.

---

## HL — The descent: loss terrain (3D + plan + section) — `sketches/plates/landscape.html`

Plate (calculus, pigment sap green). **Subject:** a loss surface
f(x, y) from `src/viz/kit/math/landscapes.ts` (`rosenbrock` scaled, or
`ravine(12)` — pick the one that engraves best and say why). Port the function
and its gradient to JS.

- **Fig. 1 — perspective** (left two thirds): the surface as a 3D specimen
  (`burin.material` with `glsl` fields: family 0 = contour lines `p.y/h`
  (height), family 1 = slicing planes across the slope, family 2 = a third
  crossing family for the darks), a hatched cast shadow optional. Wash sap
  green only on the basin around the minimum (use `toneGLSL` or a second mesh).
- **Fig. 2 — plan** (upper right): the same function seen from above, drawn
  with the 2D engine: contour lines (marching squares, see
  `src/viz/kit/math/contour.ts`) and **hachures**: short strokes laid along
  −∇f, length ~ spacing, width ∝ |∇f| (normalised), on a grid with slight
  jitter. This is the exact gradient field.
- **Fig. 3 — section** (lower right): the profile of f along the route of the
  selected optimiser, drawn like a geological section (a ruled baseline, the
  profile line, hatching below it).

**The pull.** A free pull (`createPull({ free: true, bounds })`) on Fig. 2:
the reader drags the **start point**. From it, three optimisers run on f for
120 steps each, exactly: gradient descent (lr η), momentum (β = 0.9), Adam
(β₁ = 0.9, β₂ = 0.999, ε = 1e-8). Choose η so all three are visibly different
on the chosen surface (state the values in the report). Routes are engraved as
expedition tracks: GD a fine dashed line, momentum a dotted line, Adam a
continuous line with a small cross every 10 steps; each ends in a small
engraved flag. Draw them in plan (2D) and projected onto Fig. 1 (project the
3D points with `burin.project`, stroke in 2D ink). When the start point moves,
routes are burnished and re-cut (trial proof while dragging: just the route
lines; when the hand rests, re-cut with the crosses and flags over ~1 s).

**Turning:** drag on bare paper outside the plan turns Fig. 1 within ±40°.

**Lettering:** title `THE DESCENT.`, italic *Three ways down the same
mountain*; a small key engraved in the margin naming the three track styles
(this is the plate's legend line, allowed: one line per optimiser in small
capitals with its track sample).

**Captions** (write three, reacting to where the routes end).
**Codex:** gradient, hachures as the exact steepest-descent field, the three
update rules; tag **exact**.

**Also build `sketches/plates/spike-glove.html`** (the point-cloud spike): the
3,000 GloVe words from `public/data/divine/glove-3k.json` (`coords` are 3D PCA;
`words` their labels) as a stippled specimen with `burin.stipple`, turnable by
drag, with five words cut in roman capitals on leaders (*king, queen, man,
woman, paris*) and the parallelogram king − man + woman engraved as swelling
lines. Report its frame time.

**Acceptance (landscape p = 0, 0.5, 1 + two different start points):** the
surface reads as an engraved terrain, not a wireframe; hachures run downhill
and are heavier on steep ground; three distinct routes; the section matches
the chosen route; no grey shading; plates stay legible on the phone layout.

---

## HA — Self-attention (2D, real data) — `sketches/plates/attention.html`

Plate (LLMs, pigment ultramarine). **Data:** `public/data/divine/gpt2-attention.json`
(GPT-2 small, MIT): `sentences[i]` has `tokens`, `weights` (row q = the query
token, causal: row q has q+1 entries that sum to 1), `logits`, `layer`, `head`,
`targetIndex`, `antecedentIndex`. Fetch it with `fetch('/public/data/divine/gpt2-attention.json')`.

**Subject.** The sentence set in roman capitals across the middle of the
plate, each token a word of lettering (kerned as words, with spaces). Above
the line, from the **query** token, an engraved arc to every earlier token j.
Each arc is a band (two swelling edge lines) whose **hatch density and line
weight ∝ weights[q][j]**: a strong arc is cut with three families, a weak one
is a single hair line, under 0.02 it is not cut at all. Arcs nest by distance
(shorter arcs lower). This is the grammar: measure = ink density.

**The pull.** A path pull along the baseline under the words: p selects the
query token (snap to the nearest token centre). Changing the query burnishes
the arcs and re-cuts them from the query outwards over ~0.6 s.

**Wash.** The token with the largest weight for the current query gets an
ultramarine wash under its lettering (a rectangle of wash with a ragged
edge, `Wash.add` with a polygon around the word), bloomed when the query
settles.

**Roundel (Fig. 2).** In the lower right margin, the query's softmax as a
little engraved specimen: logits as a row of vertical stems (height ∝ logit),
and under them the weights as hatched columns (density ∝ weight), with the
equation `softmax(qkᵀ/√d)` cut in italic. Leader from the query word to the
roundel.

**Sentences:** keys `1`, `2`, `3` switch sentence (lay a new sheet: the
lettering is cut afresh). Default sentence 0 with query = `targetIndex` ("it"),
whose arc to "lighthouse" (antecedent) should be the strongest.

**Lettering:** running head `PART VII · LANGUAGE MODELS` / `PL. XLI.`; title
`SELF-ATTENTION.`; italic *Where does a word look?*; a script note written
near the strongest arc: *"it" looks back to "lighthouse"* (built from the
data, not hard-coded, for other sentences).

**Captions** (write ≥3 that react to the query and weights).
**Codex:** attention weights as a softmax over earlier tokens, layer 5 head 10
of GPT-2 small, tag **exact (real model data)**.

**Portrait:** the sentence wraps onto two or three lines; arcs then go from
the query to earlier tokens across lines as curved leaders; check it reads.

**Acceptance (p at three different queries + sentence 2):** strongest arc
obviously the heaviest ink; weak arcs hair-fine; wash on the max token; roundel
legible; no colour except the one wash.

---

## HS — The site mock (static HTML/CSS) — `sketches/plates/site/`

Static mocks of four site pages in the new direction, sharing one stylesheet:
`site/site.css`, `site/home.html`, `site/list.html` (List of Plates),
`site/part.html` (one track: linear algebra), `site/lesson.html` (a lesson page:
matrices as transformations). Real content: take titles, questions, summaries
and track names from `src/content/curriculum/` (`tracks.ts`, `lessons/*.ts`):
read them and paste the text in (no build step).

- **Paper:** `#f1e8d2` page with a paper texture (a tiled image you generate
  once with a small canvas script into `site/paper.png`, or an inline SVG
  `feTurbulence` multiplied faintly; no visible gradient banding).
- **Type:** `../kit/fonts.css`. Bodoni Moda capitals for titles and labels,
  EB Garamond for body (18 px, line-height 1.55), Pinyon Script only for a
  marginal note or two. No monospace, no sans.
- **Components:** running head (site name left, page name right, rule plus
  hairline under it); colophon footer; plate cards (plate mark bevel, roman
  numeral, a small engraved emblem drawn with the kit engine into a canvas per
  track, title in capitals, italic tagline, a 14 px wash swatch); rules and
  fleurons between sections; links as ink with hairline underline, heavier
  rule on hover; "buttons" as engraved labels in a ruled square box.
- **home.html:** a frontispiece band (embed `../frontispiece.html` in an
  iframe if it exists, else a placeholder plate box with the title), the eight
  Parts as plate cards, "Plates to begin with", "Routes" as two itineraries
  drawn like a printed route list with roman numerals.
- **list.html:** the List of Plates, set like a book's list of illustrations:
  Part headings, then `PL. I. — Distributions and sampling ………… p. 1` style
  dotted leaders; planned plates in italic *in preparation*.
- **part.html:** a Part title page: large roman numeral, title, the track's
  pigment swatch, its plates as cards, "builds on / leads to" as
  cross-references.
- **lesson.html:** the plate (embed `../matrices.html` in an iframe if it
  exists, else a placeholder), then *Explanation of the Plate* set as a book
  page: the maths (KaTeX not available: write the equations as engraved
  italic text), *Where this appears in machines*, *What the plate simplifies*,
  *Further reading*, and in the margin *Builds on* / *Leads to*.
- Responsive: phone 375 px and desktop 1280 px.

**Acceptance:** screenshot each page at 1280×800 (full page) and 375×812 with
Playwright (write a tiny script in `sketches/plates/site/shot-site.mjs` that
reuses `sketches/divine/tools/serve.mjs`); every item of the anti-slop
checklist holds; it reads as a book, not a web app.
