# Noise to Meaning: project record

A living document. It says what the project is, what has been decided and
why, and where it is going. Update it whenever a decision is made or
reversed: add a row to the decision log, change the direction section, and
bump the date below. Detailed specs live in their own documents and are linked
from here; this page should stay readable on its own.

Last updated: 2026-12-06

## What it is

An atlas of the maths behind AI. Eight tracks cover the foundations
(probability, linear algebra, calculus) and the models built on them
(classical machine learning, deep learning, diffusion models, large language
models, optimisation and search). Every lesson asks one question and answers
it with something the reader can touch.

- **Audience:** self-learners, and classrooms (projectors, laptops, phones).
- **Delivery:** a static export on GitHub Pages. No analytics, no accounts,
  no cookies.
- **Classroom quiz:** a live quiz at `/play`, with its own relay on
  Cloudflare. It is frozen against site redesigns (see
  [classroom-quiz.md](classroom-quiz.md)).

## Where it stands

| Area | State |
| --- | --- |
| Curriculum | 46 lessons in 8 tracks; 30 live, 16 planned (LLMs and optimisation not started). See [remaining-lessons.md](remaining-lessons.md). |
| Site design | "Night Observatory" redesign, on branch `redesign/night-observatory`, not merged. |
| Visualisations | Direction changed on 2026-12-05 from a particle field to instruments of light; every lesson is planned in [light-plan.md](light-plan.md). Three standalone sketches in `sketches/light/`. The particle pilot (matrices) stays until its light version passes the bar. |
| The law | Built into the engine (borrow, release, track clouds) and carried over to light. Not yet judged on a phone or a projector. |
| Quiz | v1 built. |

Live lessons per track (working tree, 2026-12-05):

| Track | Live | Planned |
| --- | --- | --- |
| Probability | 5 | 0 |
| Linear algebra | 5 | 0 |
| Calculus for AI | 6 | 0 |
| Classical machine learning | 4 | 2 |
| Deep learning | 6 | 1 |
| Diffusion models | 4 | 1 |
| Large language models | 0 | 8 |
| Optimisation and search | 0 | 4 |

## Stack

Next.js 16 (static export, Turbopack), React 19, Tailwind 4, three.js 0.185,
KaTeX rendered at build time, Vitest for pure logic, Playwright for end to
end. Per-page JavaScript budgets are enforced by `npm run budget`: 235 KiB
gzip for SVG and canvas lessons, 380 KiB for WebGL lessons, 200 KiB for home
and the atlas.

## Principles

These hold across the whole site. The first four came with the project; the
rest came with the visualisation rework.

1. **One idea per lesson.** The default state is already interesting.
2. **Honesty.** Simplifications are listed; claims link to a reference.
3. **Everyone can use it.** Keyboard, screen readers, reduced motion, 360 px
   phones.
4. **Light pages.** Static, budgeted, nothing loaded that a page does not use.
5. **Awe and touch together.** Beautiful at rest, and the reader's hands are
   on the maths.
6. **Pull the result.** The reader grabs an outcome and the instrument gives
   way by the real maths. (Until 2026-12-05: "sculpt".)
7. **The world is the page.** Full-bleed WebGL with a game-style HUD on top,
   not a page with a figure box.
8. **One grammar.** Each light cue means one thing on every page.
9. **The law:** nothing is created, nothing is destroyed (below).
10. **Honest optics.** Light is used where it is the true maths or a faithful
    analogue, and each lesson says which; elsewhere, plain geometry.

## The direction

> **Updated 2026-12-06.** The manner is now the Refocus style (a cloud of light carried by a map, the reader's hand on a spark, dusk to dawn), planned as eight worlds in [worlds-plan.md](worlds-plan.md). The text below is the 2026-12-05 direction; its content, the law and the grammar still hold.

Since 2026-12-05 the medium is **instruments of light**, and the core verb is
**pull the result**. The full plan, for every lesson, is
[light-plan.md](light-plan.md); the reasoning is in
[vision-review.md](vision-review.md). The particle-field spec in
[world-vision.md](world-vision.md) still holds for the architecture and the
law.

### Instruments of light

Light is the site's physical medium and visual grammar — not a cookie-cutter
prop forcing every algorithm into a row of lenses on a rail. Each algorithm gets
the spatial form native to its own mathematics (grazing tangent lasers,
wavefront media, stained-glass room slicers, 16-tree voting amphitheatres,
concentric RNN/LSTM memory rings, 3D receptive-field pyramids, gossamer GAN
sheets, laminar diffusion time-tunnels, fusing BPE letter-crystals, clockwork
RoPE dials, fog-of-war lanterns), while all 46 obey the same laws of conserved
light. Beams in flight scatter faintly as smooth mist ribbons (zero-latency
trajectory cues), while quantitative meaning is read on flat surfaces or
waterline reliefs so perspective never distorts density. Light is used only
where it is the true maths or a faithful analogue, and the codex says which.

### Pull the result

The reader grabs an outcome (a star's image, a word's brightness, the edge of
a shadow) and drags; the parameters follow by an exact solve or by gradient
steps. Which parts move, and how stiffly, is the lesson. The pull replaces
most HUD controls.

### One world, from noise to meaning

The whole site is one field of light. At rest the nebula is out of focus, and
entering a lesson brings its instrument into focus. The field never unmounts:
moving between pages makes the light flow from one instrument to the next,
and the camera glides through the nebula. "From noise to meaning" stops being
a tagline and becomes the navigation.

### The law

A visit has a fixed pool of photons. Everything visible borrows from it and
gives the photons back:

- Nothing fades in or out, ever. Not even for reduced motion, where photons
  jump instead of flying.
- Every arrival has a visible source: the nearest haze or the lesson's track
  cloud. Blocked light scatters back into the haze.
- Collapse is merging: photons land on one spot, the count is kept, and where
  two identities land together their colours mix to white.
- The HUD, observation log, codex and the exposures on plates are the
  observer's records, outside the law. A plate is never faded; a fresh one
  slides in.

With light the law is physics: passive optics only move light. It suits the
subject: determinants, probability, softmax, attention, diffusion and
transport are all about conserving something.

### The grammar

| The reader sees | It means |
| --- | --- |
| Brightness | Measure: probability, weight, density, area scale |
| Glare halo (blaze) | Extreme concentration: caustics, sharp focus, mode collapse |
| Colour of light, accent against counter | Identity: class, source, or sign (never two things in one lesson) |
| Pearl white | Both identities together: merged, unsure, indistinguishable |
| Shadow | A projection; a lost dimension |
| Mirror image | Orientation flipped |
| Blur + waist arcs | Uncertainty: possible worlds disagree |
| Focus | Certainty; noise turning into meaning |
| Long exposure | Change over time; samples accumulating |
| Light in the wrong place | Error |
| Edge of light and shadow | A threshold; a decision boundary (penumbra for smooth probabilities) |
| Stops of darkness (with step-wedge) | Bits: surprise ($-\log_2 q$), the loss |
| Light in the return lane | The pull: a gradient |
| Haze | Light not in use |

### Track clouds

Each track has its own tinted cloud in the nebula. A lesson borrows its
photons from its track's cloud and returns them when the reader leaves.

### Lesson content

Lessons are rewritten, not ported:

- **Subject:** data the instrument acts on. Every lesson shows its idea
  acting on data.
- **Voice:** an observation log. Short present-tense notes, a challenge per
  observation, and live notes that react to what the reader did.
- **Interface:** the pull, in the world (with quiet optical reticles, waist
  calipers and tension filaments); empty right-hand HUD panels collapse, and
  sequential benches rotate top-to-bottom on portrait phones.
- **Maths:** the active step's equation renders in crisp build-time KaTeX in
  the observer HUD (replacing 1,600-particle `glyphs.ts` dot clouds); the full
  derivations and honesty tags live in the codex drawer.
- **3D:** the apparatus in 3D, with a guided camera per observation (subtle
  orbit on desktop, no free orbit on phones so touches always pull).

## Roadmap

In order. Each step is judged before the next starts.

1. ~~**The law in the engine.**~~ Done 2026-12-05: forms release particles,
   and an allocator draws them from the track cloud or the nearest haze.
2. ~~**Track clouds**~~ Done: eight fixed clouds, one per track.
3. ~~**The pilot obeys the law.**~~ Done: ghost, wall, spare particles and
   background dimming fixed.
4. ~~**The pilot's cues.**~~ Done: conserved ink, inside out, null-space
   beam, sparks, wall ripples, equations from haze.
5. ~~**Judge the pilot.**~~ Judged 2026-12-05: well made, but the standard
   diagram in dots. Replaced by instruments of light
   ([vision-review.md](vision-review.md)); three sketches tested it.
6. ~~**Record the new direction.**~~ Done 2026-12-05:
   [light-plan.md](light-plan.md) plans all 46 lessons.
7. **Engine HDR fix & the optics kit:** linear `HalfFloatType` accumulation,
   max-norm hue-preserving tone map + glare skirt, ≤ 65% pool borrow cap,
   responsive HUD/portrait layout, mist ribbons, SDF apparatus, pure tracer,
   `usePull`, photometer and step-wedge. Done when the three sketches look as
   good or better inside the site.
8. **The pilot in light:** matrices, all six observations. Judge on a laptop,
   a phone and a projector, then lock the grammar.
9. **Home and atlas:** the resting nebula as defocused light; entering a
   lesson focuses its instrument. The home hero's 2D canvas goes.
10. **Tracks, in order:** linear algebra, calculus, probability, deep
    learning, classical machine learning, diffusion, large language models,
    optimisation. Planned lessons are built in light directly.
11. **Merge the redesign** once the converted site meets the quality bar and
    the budgets.

## Decision log

Newest first. When a decision is reversed, add a new row; do not edit the old
one.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-05 | Give every algorithm its own conceptually native light form in [light-plan.md](light-plan.md) instead of forcing all 46 lessons onto a uniform lens-and-plate rail (e.g. grazing tangent lasers & parabolic headlights in calculus instead of double-angle mirrors; ReLU wedges, XOR chord+sheet webs, 3D conv pyramids, concentric RNN/LSTM echo rings, 100-frame residual tunnels & gossamer GAN sheets in deep learning; $t \in [1,0]$ flow tunnels in diffusion; fusing letter-crystals, semicircular attention, clockwork RoPE dials & bridges-vs-vaults columns in LLMs; stained-glass shutters & 16-tree amphitheatres in classical ML) | One shared grammar of light should unify the site without making 46 distinct algorithms look monotonous or hiding simple maths behind indirect optical tricks |
| 2026-12-05 | Review and revise [light-plan.md](light-plan.md): scene-wide linear `HalfFloatType` accumulation with max-norm tone mapping + glare skirt (replacing per-sprite sRGB gamma and flat 2-channel clamping); mist ribbons for zero-latency beam visibility; $2\times 2$ transverse lenses on a 3D rail for `matrices`; signed quenching at detectors for SVD and convolutions; helical lamp-and-tile mounts instead of polarisation for RoPE; series-product MLE plate; HUD KaTeX instead of particle equations; ≤ 65% pool borrow cap; portrait top-to-bottom benches and collapsed empty right HUD panels | Caught visual, optical and mathematical flaws in the first light-plan draft before starting engine work |
| 2026-12-06 | Adopt the Refocus art style for every track, as eight worlds with a chapter per lesson, built on a shared kit extracted from Refocus ([worlds-plan.md](worlds-plan.md)); new scenes per lesson, not restyled ones | The user saw Refocus on a second device, loved it, and asked for a plan that thinks out of the box |
| 2026-12-06 | Pause lesson conversion until the art direction is settled through hero pieces ([art-direction.md](art-direction.md)); the light-plan's content stays, its manner (diagram on a bench) is under review | The user: the converted lessons are "not art", "generic like any math book"; the aim is to "reach the divine" |
| 2026-12-06 | Build the eight worlds as self-contained packages handed to cheaper agents, each from a full spec, with one final review instead of per-world judging ([worlds-work.md](worlds-work.md)); flagships included; the kit lives in `sketches/divine/kit/` until an integration decision after the review | The user: write the plan so cheaper sub-agents can pick it up and work separately, with just a final review |
| 2026-12-06 | Real data for the language-model chapters: GloVe (PDDL) downloaded, and a Python environment (CPU torch, transformers) with GPT-2 small (MIT) for attention, logit lens and continuations, kept in git-ignored folders under `sketches/divine/data/` and pinned in its `requirements.txt` | The user asked for the downloads and environments to be set up; Python reliably exposes attentions and hidden states |
| 2026-12-05 | Lessons are built from a written spec by a cheaper model (Sonnet), with a standalone sketch first when a lesson needs a new instrument; the lead reviews visually and the user judges each track on devices | The user's preference; the three sketches showed the loop works |
| 2026-12-05 | Screens that carry meaning use per-colour exposure: each colour saturates at its own hue, and white appears only where both arrive | In the sketches, one dense colour turned white and blurred the meaning of mixing |
| 2026-12-05 | Light is used only where it is the true maths or a faithful analogue, and each lesson's codex says which; elsewhere plain geometry and the pull | Guards against metaphor creep |
| 2026-12-05 | Replace the particle field's medium with instruments of light, the ten-channel grammar with the light grammar, and sculpting with pulling the result, for every lesson. Keep the world, the law, track clouds, the content language and the architecture | The pilot read as the standard diagram in dots ([vision-review.md](vision-review.md)); sketches of matrices, backprop and decoding read with no legend |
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

Open questions remaining after the light-plan review (when to merge the branch,
and the atlas view) are listed at the end of [light-plan.md](light-plan.md).
Still open from the field:

- The layout of the eight track clouds, and how a lesson shows inside its
  cloud on the atlas.
- Whether points very close to the camera keep softening (observer optics) or
  are pushed aside instead.
- The photon count is fixed per device (9k, 14k or 20k). A GPU path would
  allow far more if a lesson needs them.
- The track clouds are faint haze; whether they should read more strongly as
  landmarks will be clearer once home and the atlas use them.

Resolved by the revised light plan: how LLM lessons map onto the grammar
(vanes, helical rotary mounts, fixed-power spotlights, a plate of words);
phone stage touches (no free orbit on phones, vertical bench rotation below
640 px); phone nebula depletion (active borrow capped at 65% of pool); and
negative values on scalar maps (signed quenching at the collector).

## Related documents

- [worlds-plan.md](worlds-plan.md): the plan for all eight tracks and 46 lessons in the Refocus style: a world per track, a chapter per lesson, the shared kit and the order of work.
- [worlds-work.md](worlds-work.md): the plan cut into work packages for agents: the package table, the rules, the page contract, the headless self-check, the report and the final review. The specs are in `sketches/divine/specs/`.
- [art-direction.md](art-direction.md): research on anime, Disney, VFX and light art, the bar v2, and the *Refocus* hero piece (under review).
- [light-plan.md](light-plan.md): instruments of light, the plan for every
  lesson, the engine work and the order.
- [vision-review.md](vision-review.md): why the particle pilot read as
  generic, and the proposal that became the light plan.
- [../sketches/light/](../sketches/light/README.md): the three standalone
  sketches and their specs.
- [world-vision.md](world-vision.md): the field's architecture, the law and
  the particle pilot (its medium and grammar are superseded).
- [remaining-lessons.md](remaining-lessons.md): the lessons still to build.
- [classroom-quiz.md](classroom-quiz.md): the quiz's design notes.
- [../README.md](../README.md) and [../CONTRIBUTING.md](../CONTRIBUTING.md):
  development, structure, the quality bar.
