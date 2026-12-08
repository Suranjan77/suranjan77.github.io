# Noise to Meaning: project record

The one living document: what the project is, where it stands, how work is
done, and what has been decided. Update it when a decision is made or
reversed (add a row to the log, newest first; never edit old rows) and when a
track is ported. Bump the date.

Last updated: 2026-12-08

## What it is

An atlas of the maths behind AI. Eight tracks cover the foundations
(probability, linear algebra, calculus) and the models built on them
(classical machine learning, deep learning, diffusion models, large language
models, optimisation and search). Every lesson asks one question and answers
it with a scene the reader can touch.

- **Audience:** self-learners, and classrooms (projectors, laptops, phones).
- **Delivery:** a static export on GitHub Pages. No analytics, no accounts,
  no cookies.
- **Classroom quiz:** a live quiz at `/play`, with its own relay on
  Cloudflare, frozen against site redesigns ([classroom-quiz.md](classroom-quiz.md)).

## Documents

| Document | Read it for |
| --- | --- |
| This file | Status, workflow, decisions, open questions |
| [worlds.md](worlds.md) | The plan: eight worlds, a chapter per lesson, the kit, data, judging |
| [art-direction.md](art-direction.md) | The bar every scene is judged against (section 3), and the research behind it |
| [teaching.md](teaching.md) | What the diffusion review found about touch, clarity and teaching, and the rules that fix it |
| [../sketches/divine/README.md](../sketches/divine/README.md) | The sketch pages: how to run them, the page contract, the self-check, the spec template |
| `sketches/divine/specs/` | Each chapter's exact spec |
| [../sketches/divine/REVIEW.md](../sketches/divine/REVIEW.md) | The final review of every sketch, with settled constants |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | How to port a chapter into the site, and the checks |
| [../README.md](../README.md) | Running, validating and the repo layout |
| [classroom-quiz.md](classroom-quiz.md) | The quiz |

## Where it stands

| Area | State |
| --- | --- |
| Site | "Night Observatory" redesign on branch `redesign/night-observatory`, not merged. All 46 lessons live. |
| Sketches | All 46 chapters, home and atlas built in `sketches/divine/` and passed review (6 December 2026). |
| Teaching layer | Rules from the diffusion review ([teaching.md](teaching.md)): kit, overlay and lesson-card pieces built; next is applying them to the five diffusion lessons (status in teaching.md section 4), then part of every port. |
| Porting | Diffusion done (5 of 46). The other 41 lessons still run the older light scenes (`form.ts` on the three.js field in `src/features/field/`). |
| Home and atlas | Still the earlier site versions; the sketches `home.html` and `atlas.html` are not yet ported. |
| Quiz | v1, frozen. |

### Porting, by track

Order follows the plan's foundations first. Tick a track when every lesson
runs its `scene.js` and the checks in `CONTRIBUTING.md` pass.

- [x] Diffusion (D1–D5): forward-noising, score-and-denoising, reverse-sampling, guidance, training-objective
- [ ] Linear algebra (L1–L5): vectors-and-dot-product, norms-and-projections, matrices-as-transformations, eigenvectors, svd-low-rank
- [ ] Calculus (C1–C6): derivatives, gradients, chain-rule-computational-graphs, jacobians, taylor-and-curvature, gradient-descent-optimisers
- [ ] Optimisation (O1–O4): landscapes-and-local-search, genetic-algorithm, particle-swarm, simulated-annealing
- [ ] Probability (P1–P5): distributions-and-sampling, bayes-rule, lln-and-clt, entropy-cross-entropy-kl, maximum-likelihood
- [ ] Classical ML (M1–M6): regression, bias-variance-overfitting, k-nearest-neighbours, support-vector-machines, decision-trees, random-forests
- [ ] Deep learning (N1–N7): universal-approximation, backpropagation, convolutions, rnn-lstm, residuals-and-normalisation, autoencoders-vae, gans
- [ ] LLMs (T1–T8): tokenisation-bpe, embeddings, self-attention, multi-head-positional, transformer-block, next-token-training, sampling-and-decoding, rlhf
- [ ] Home and atlas (H1)
- [ ] Retire the field: once every lesson is ported, remove `src/features/field/`, the `form.ts` files and the old HUD layout, and re-baseline the budgets

## How work is done

1. **Design in the sketch, ship in the site.** A scene is designed, fixed and
   judged as a sketch page against its spec; the site copy is a faithful port.
2. **Port one track at a time,** following [CONTRIBUTING.md](../CONTRIBUTING.md):
   port the scene, write the beats for the lesson's steps, rewrite the
   lesson's text to match, check every step in a real browser on the GPU.
3. **Commit and push after each track** (or any smaller unit that leaves the
   site working), once lint, types, unit tests and the build pass.
4. **Judge on devices** once per world: a laptop, a phone, a projector.

## Stack

Next.js 16 (static export, Turbopack), React 19, Tailwind 4, KaTeX rendered at
build time. Scenes: raw WebGL 2 (the Divine kit) for ported lessons; three.js
0.185 for the older field. Vitest for pure logic, Playwright for end to end.
Per-page JavaScript budgets are enforced by `npm run budget`.

## Principles

1. **One idea per lesson.** The default state is already interesting.
2. **Awe is the door, the lesson is the room.** Every chapter ends on a stated,
   checkable claim, in a caption and in the codex.
3. **Honesty.** Each scene's codex tags it exact, analogue or plain, and the
   maths in the code matches its spec. Simplifications are listed in the
   lesson's assumptions; claims link to a reference.
4. **Everyone can use it.** Keyboard parity for every handle, screen-reader
   descriptions, reduced motion, 360 px phones, a fallback without WebGL 2.
5. **Light pages.** Static, budgeted, nothing loaded that a page does not use;
   data only on the chapters that need it.

The rules every scene keeps are in [worlds.md](worlds.md) section 1.

## History of the direction

- **By 2026-12-04:** the Night Observatory redesign of the whole site, with SVG
  and canvas figures per lesson.
- **2026-12-05, the field:** one persistent three.js particle field with a law
  (nothing created, nothing destroyed). Judged the same day as "the standard
  diagram in dots".
- **2026-12-05, instruments of light:** each lesson an optical instrument in
  the field. Built for most lessons; judged "generic like any math book".
- **2026-12-06, art direction and Refocus:** a hero piece in a new manner (a
  cloud of light carried by a map, the reader's hand on a spark, dusk to
  dawn), adopted for every track as eight worlds, built as sketches from
  written specs and reviewed.
- **2026-12-06 onward:** porting the worlds into the site.

The removed plans for the earlier directions are in git history (before
commit "Clean up the repo", 2026-12-08).

## Decision log

Newest first.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-08 | Bar version 3 and a teaching layer for ported scenes ([teaching.md](teaching.md)): grab-only handles, no hover effects, few named traces, no parallax or drift; named controls instead of the bead and hidden keys; labels and one gauge per lesson; steps set up a task and wait, Show me plays the goal, observations follow the doing, a prediction per lesson; grains drawn clear, glow restrained. Diffusion first, then every port | The user: interaction weak, teaching low, "lines randomly when touched", "smoky or unclear visual". Checked on the GPU: a press anywhere teleported the spark, hover drew up to 250 paths off the stage, 22 of 24 steps ticked themselves, the bar's "no legend" and "controls disappear" hid what the reader needed |
| 2026-12-08 | Clean-up: one copy of the data (`public/data/divine/`, generators in `scripts/data/`); superseded plans (field vision, vision review, light plan, remaining lessons, work packages), the light sketches and the per-package reports removed (all in git history); dead code removed; docs reduced to this record, [worlds.md](worlds.md), [art-direction.md](art-direction.md), the quiz notes, `CONTRIBUTING.md` and the sketches README | Four successive directions had left five plans that contradicted each other, and 15 MB of duplicated data |
| 2026-12-06 | Integration: a lesson runs its world in its own canvas (`src/viz/divine/`: a site copy of the kit, `DivineCanvas`, `DivineStage`, a `host` API); chapters are ported one track at a time, faithful to the sketch, with lesson steps driving the scene's beats. Pilot `reverse-sampling`, then the diffusion track | Lets the reviewed sketches go live unchanged; merging the field engine with the kit was not worth it |
| 2026-12-05 | Give every algorithm its own conceptually native light form in the light plan instead of forcing all 46 lessons onto a uniform lens-and-plate rail (e.g. grazing tangent lasers & parabolic headlights in calculus instead of double-angle mirrors; ReLU wedges, XOR chord+sheet webs, 3D conv pyramids, concentric RNN/LSTM echo rings, 100-frame residual tunnels & gossamer GAN sheets in deep learning; $t \in [1,0]$ flow tunnels in diffusion; fusing letter-crystals, semicircular attention, clockwork RoPE dials & bridges-vs-vaults columns in LLMs; stained-glass shutters & 16-tree amphitheatres in classical ML) | One shared grammar of light should unify the site without making 46 distinct algorithms look monotonous or hiding simple maths behind indirect optical tricks |
| 2026-12-05 | Review and revise the light plan: scene-wide linear `HalfFloatType` accumulation with max-norm tone mapping + glare skirt (replacing per-sprite sRGB gamma and flat 2-channel clamping); mist ribbons for zero-latency beam visibility; $2\times 2$ transverse lenses on a 3D rail for `matrices`; signed quenching at detectors for SVD and convolutions; helical lamp-and-tile mounts instead of polarisation for RoPE; series-product MLE plate; HUD KaTeX instead of particle equations; ≤ 65% pool borrow cap; portrait top-to-bottom benches and collapsed empty right HUD panels | Caught visual, optical and mathematical flaws in the first light-plan draft before starting engine work |
| 2026-12-06 | Adopt the Refocus art style for every track, as eight worlds with a chapter per lesson, built on a shared kit extracted from Refocus ([worlds.md](worlds.md)); new scenes per lesson, not restyled ones | The user saw Refocus on a second device, loved it, and asked for a plan that thinks out of the box |
| 2026-12-06 | Pause lesson conversion until the art direction is settled through hero pieces ([art-direction.md](art-direction.md)); the light-plan's content stays, its manner (diagram on a bench) is under review | The user: the converted lessons are "not art", "generic like any math book"; the aim is to "reach the divine" |
| 2026-12-06 | Build the eight worlds as self-contained packages handed to cheaper agents, each from a full spec, with one final review instead of per-world judging (the work packages); flagships included; the kit lives in `sketches/divine/kit/` until an integration decision after the review | The user: write the plan so cheaper sub-agents can pick it up and work separately, with just a final review |
| 2026-12-06 | Real data for the language-model chapters: GloVe (PDDL) downloaded, and a Python environment (CPU torch, transformers) with GPT-2 small (MIT) for attention, logit lens and continuations, kept in git-ignored folders under `sketches/divine/data/` and pinned in its `requirements.txt` | The user asked for the downloads and environments to be set up; Python reliably exposes attentions and hidden states |
| 2026-12-05 | Lessons are built from a written spec by a cheaper model (Sonnet), with a standalone sketch first when a lesson needs a new instrument; the lead reviews visually and the user judges each track on devices | The user's preference; the three sketches showed the loop works |
| 2026-12-05 | Screens that carry meaning use per-colour exposure: each colour saturates at its own hue, and white appears only where both arrive | In the sketches, one dense colour turned white and blurred the meaning of mixing |
| 2026-12-05 | Light is used only where it is the true maths or a faithful analogue, and each lesson's codex says which; elsewhere plain geometry and the pull | Guards against metaphor creep |
| 2026-12-05 | Replace the particle field's medium with instruments of light, the ten-channel grammar with the light grammar, and sculpting with pulling the result, for every lesson. Keep the world, the law, track clouds, the content language and the architecture | The pilot read as the standard diagram in dots (the vision review); sketches of matrices, backprop and decoding read with no legend |
| 2026-12-05 | The Flatten preset crushes across the slabs' gap (rows at right angles to their normal) | The sparks showed the old preset kept the classes 0.61 apart, contradicting the observation text |
| 2026-12-05 | Inside out is shown by a double skin offset along cofactor normals, not by recolouring on the sign of det | The swap then happens in the geometry, continuously through det = 0 |
| 2026-12-05 | No new libraries for the law's machinery; three.js plus small pure modules | Each piece is a few dozen lines and runs once per form; a dependency would add weight without saving work |
| 2026-12-05 | The law is strict: no fading at all, including for reduced motion (particles jump instead) | A softer rule would let fading creep back in as a shortcut |
| 2026-12-05 | Each track gets a cloud in the nebula; lessons borrow from it | Gives the nebula a geography and makes navigation mean something |
| 2026-12-05 | Adopt the law (nothing created, nothing destroyed) and one meaning per visual channel | To be unlike the many particle and maths animations that fade things in and out; the maths is mostly about conservation |
| 2026-12-05 | Add visual cues in the world for concepts like the determinant, not only numbers in the HUD | The reader should see the idea happen |
| 2026-12-05 | Go 3D: the pilot is a full 3×3 world, guided camera plus free orbit, and the resting field is a 3D nebula | "Why stick to 2D": the field has the potential |
| 2026-12-05 | Rewrite lesson content for the field: data a layer reshapes, observation log, instrument HUD, maths in the world plus a codex | Ported content and figures looked out of place in the new world |
| 2026-12-05 | Replace per-lesson figures with one persistent WebGL particle field, HUD layout, sculpt and physics; WebGL required, no sound; pilot on matrices first | The old figures felt generic and passive, and did not match the Night Observatory design |
| By 2026-12-04 | Night Observatory redesign of the site, on its own branch | The site needed its own identity |
| By 2026-11-26 | Classroom quiz v1, frozen against site redesigns | Classrooms need a stable tool |

## Open questions

- **Merge:** when to merge `redesign/night-observatory` into `main` (after all
  tracks are ported, or track by track behind the current lessons).
- **Phones:** the kit's phone path (fewer motes, DPR 1.5) has not been timed on
  a mid-range phone in the site.
- **Sound:** an optional, off-by-default score per world. An earlier decision
  says no sound.
- **The skill:** write the art direction up as a skill now that the kit is
  real?
- **Budgets:** re-baseline per-page budgets once the field is retired.
