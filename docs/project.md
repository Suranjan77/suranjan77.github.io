# Noise to Meaning: project record

A living document. It says what the project is, what has been decided and
why, and where it is going. Update it whenever a decision is made or
reversed: add a row to the decision log, and change the sections above it. The
work in progress is [the plan](superpowers/plans/2026-12-10-lesson-compositions.md), the only plan in the repository.

Last updated: 2026-12-10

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
  [classroom-quiz.md](classroom-quiz.md)). It is a hidden path the author
  shares with a class: no link to it from the header, footer, search, About
  page or sitemap.

## Where it stands

| Area | State |
| --- | --- |
| Curriculum | 46 lessons in 8 tracks, all live. |
| Direction | **The Atlas of Plates** (since 2026-12-08): every page and every lesson is an engraved copperplate. See [plates-direction.md](plates-direction.md). |
| Lessons | 9 are engraved plates (the slugs in `src/viz/plate-lessons.ts`); 37 still run on the particle field and its floating HUD, Every lesson, the nine included, gets its own composition under [the plan](superpowers/plans/2026-12-10-lesson-compositions.md). |
| Site design | Paper and ink (P-site, 10 Dec, desktop; waiting for review). Field lessons keep the old dark design on their own page until each becomes a plate. |
| Branch | `redesign/atlas-of-plates`, not merged. |
| Quiz | v1 built, frozen. |

## Stack

Next.js 16 (static export, Turbopack), React 19, Tailwind 4, three.js 0.185,
KaTeX rendered at build time, Vitest (with jsdom for component tests),
Playwright for end to end. Plates use the kit in `src/viz/plate/` (Canvas 2D
plus a three.js engraving shader). Per-page JavaScript budgets are enforced by
`npm run budget`.

## Principles

1. **One idea per lesson.** The default state is already interesting.
2. **Honesty.** Simplifications are listed; claims link to a reference; each
   plate's codex carries an honesty tag (exact, analogue or plain).
3. **Everyone can use it.** Keyboard, screen readers, reduced motion, 360 px
   phones. Every claim drawn on a plate is also in the text.
4. **Light pages.** Static, budgeted, nothing loaded that a page does not use.
5. **Awe and touch together.** Beautiful at rest, and the reader's hands are
   on the maths.
6. **Touch the maths.** Each lesson has a control chosen for its subject; a step is a
   starting state and a challenge the reader meets ([the design](superpowers/specs/2026-12-10-lesson-compositions-design.md)).
7. **One material.** One ink on cream paper, tone only as hatching, colour only as
   a reserved wash. Nothing fades, slides or pops (`plates-direction.md` §2, §5).
8. **Teaching inside the plate.** Observation log, challenge, live notes and
   codex are part of the lesson page.

## The direction

[plates-direction.md](plates-direction.md) is the bar: the medium, tokens, type,
motion verbs, the grammar of a plate, 3D engraved specimens, the site, and the
anti-slop checklist. [The design](superpowers/specs/2026-12-10-lesson-compositions-design.md) gives every lesson its own picture, and
[the plan](superpowers/plans/2026-12-10-lesson-compositions.md) is how it gets built.

Earlier directions (the particle field, instruments of light, the Refocus worlds)
are in git history only. Their **content** (what each lesson teaches, the exact
maths) lives on in the lesson objects in `src/content/curriculum/lessons/`.

## Decision log

Newest first. When a decision is reversed, add a new row; do not edit the old
one.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-11 | No review stops: the lead writes every design and card first, the local agent builds everything, and the user reviews once at the end. Findings from each review are recorded in the plan and fed back into the card rules | The user, after the kit review: "review will be done after everything is done" |
| 2026-12-10 | Every lesson its own picture: no shared layout, a subject per lesson inside a world per topic, controls chosen per lesson, steps freed from the slider ([design](superpowers/specs/2026-12-10-lesson-compositions-design.md)). The nine built lessons are redesigned too. Code is built by the local Qwen agent (8-bit, 64k context) one card per fresh session; the lead designs and reviews. Old plans, designs and queues were deleted: [the plan](superpowers/plans/2026-12-10-lesson-compositions.md) is the only plan | The user: "Art is not art if it is applied everywhere mechanically"; the visuals must not be generic |
| 2026-12-10 | Reader-facing wording is plain learning language: lesson, topic, step, slider, All lessons. No plate, engraving, ink, Part, roman-numeral or Latin words anywhere a reader sees, canvas text included. Code names and `/atlas` URLs stay. Rule in [plates-direction.md](plates-direction.md) §11 | The user: "don't make it sound like the design system"; it's a website where people learn maths and AI from visualisations. "Goal is to not make it cringe" |
| 2026-12-10 | Site pages are set in Fraunces and Source Serif 4 (in place of Bodoni Moda, EB Garamond and Pinyon Script). Canvas lettering inside the plates stays in the engraving faces, and the visualisations are not restyled. The explanations panel is set for reading (wider, 17 px, open leading, numbered steps) | The user: the old faces were not easy to read; wanted a modern, readable face that fits the design. On the canvases: "leave the visualisation, it's a work of art" |
| 2026-12-10 | The classroom quiz is a hidden path: not linked from the site's header, footer, search, About page or sitemap | The user shares it with classes separately |
| 2026-12-10 | The site pages follow the plates: paper and ink, running head, colophon, engraved emblems; no copper-plate frame (plate mark or bevel) on site pages. Lessons still on the field keep the dark look for their page only | The user: pages up to the standard of the plates, inspired by the site mock but without its plate frame |
| 2026-12-09 | Desktop first: this version of the site is built, checked and reviewed on desktop only. Phone and tablet work (portrait layouts, touch, 375 px checks) is deferred to the next version. Existing portrait code stays but is not extended or reviewed | The user, after the first plate's review; the matrices plate approved on desktop the same day |
| 2026-12-09 | Matrices states 1 and 5 are retitled to what the plate draws ("A shear keeps the volume", "Below zero, the solid turns inside out"); the readout-neuron and core-in-ring ideas move to the classical-ML plates | The bridging titles claimed ideas the plate did not show |
| 2026-12-09 | Docs consolidated: next-steps.md is the single to-do list; superseded plans moved to archive/; repository cleanup of earlier directions is planned in next-steps §2 | Five art directions had left docs, sketches and code behind |
| 2026-12-09 | Plate pages are the plate alone, full screen (no site header or footer, a small corner link back to the track). Short things are written on the plate: the challenge and notes in its caption (a tick when met), the equations in a legend the scene places (`host.legend`). Only the long explanations live in a hideable HUD panel of lenses (Explanation, In AI, Reading; `L`, `1`–`3`, `?`, Esc). The page re-inks the site's dark-theme tokens for paper | The user: the text was unreadable; the visual should use the entire screen; maths and small things on the plate, only the long explanations on the HUD, as different lenses |
| 2026-12-08 | Builds run on a local Qwen model via opencode, one exact task file at a time; the lead reviews images | Cost |
| 2026-12-08 | Plates are mounted in React (`PlateStage`), with the pull as the step control; teaching content lives in the lesson `.ts` files (`claim` per step); one server-rendered codex; no sound; spec numbering wins (matrices = PL. XXII) | plates-session-plan.md §3, §10 |
| 2026-12-08 | Redesign the whole site and every lesson as an Atlas of engraved plates (Copperplate Engraving, after Lemo-Opuscar; engine vendored under MIT, style text not copied) | The user: the Night Observatory site and the Refocus visuals "still look and feel like AI slop" |
| 2026-12-05 | Give every algorithm its own conceptually native light form in light-plan.md instead of forcing all 46 lessons onto a uniform lens-and-plate rail (e.g. grazing tangent lasers & parabolic headlights in calculus instead of double-angle mirrors; ReLU wedges, XOR chord+sheet webs, 3D conv pyramids, concentric RNN/LSTM echo rings, 100-frame residual tunnels & gossamer GAN sheets in deep learning; $t \in [1,0]$ flow tunnels in diffusion; fusing letter-crystals, semicircular attention, clockwork RoPE dials & bridges-vs-vaults columns in LLMs; stained-glass shutters & 16-tree amphitheatres in classical ML) | One shared grammar of light should unify the site without making 46 distinct algorithms look monotonous or hiding simple maths behind indirect optical tricks |
| 2026-12-05 | Review and revise light-plan.md: scene-wide linear `HalfFloatType` accumulation with max-norm tone mapping + glare skirt (replacing per-sprite sRGB gamma and flat 2-channel clamping); mist ribbons for zero-latency beam visibility; $2\times 2$ transverse lenses on a 3D rail for `matrices`; signed quenching at detectors for SVD and convolutions; helical lamp-and-tile mounts instead of polarisation for RoPE; series-product MLE plate; HUD KaTeX instead of particle equations; ≤ 65% pool borrow cap; portrait top-to-bottom benches and collapsed empty right HUD panels | Caught visual, optical and mathematical flaws in the first light-plan draft before starting engine work |
| 2026-12-06 | Adopt the Refocus art style for every track, as eight worlds with a chapter per lesson, built on a shared kit extracted from Refocus (worlds-plan.md); new scenes per lesson, not restyled ones | The user saw Refocus on a second device, loved it, and asked for a plan that thinks out of the box |
| 2026-12-06 | Pause lesson conversion until the art direction is settled through hero pieces (art-direction.md); the light-plan's content stays, its manner (diagram on a bench) is under review | The user: the converted lessons are "not art", "generic like any math book"; the aim is to "reach the divine" |
| 2026-12-06 | Build the eight worlds as self-contained packages handed to cheaper agents, each from a full spec, with one final review instead of per-world judging (worlds-work.md); flagships included; the kit lives in `sketches/divine/kit/` until an integration decision after the review | The user: write the plan so cheaper sub-agents can pick it up and work separately, with just a final review |
| 2026-12-06 | Real data for the language-model chapters: GloVe (PDDL) downloaded, and a Python environment (CPU torch, transformers) with GPT-2 small (MIT) for attention, logit lens and continuations, kept in git-ignored folders under `sketches/divine/data/` (now `scripts/data/`) and pinned in its `requirements.txt` | The user asked for the downloads and environments to be set up; Python reliably exposes attentions and hidden states |
| 2026-12-05 | Lessons are built from a written spec by a cheaper model (Sonnet), with a standalone sketch first when a lesson needs a new instrument; the lead reviews visually and the user judges each track on devices | The user's preference; the three sketches showed the loop works |
| 2026-12-05 | Screens that carry meaning use per-colour exposure: each colour saturates at its own hue, and white appears only where both arrive | In the sketches, one dense colour turned white and blurred the meaning of mixing |
| 2026-12-05 | Light is used only where it is the true maths or a faithful analogue, and each lesson's codex says which; elsewhere plain geometry and the pull | Guards against metaphor creep |
| 2026-12-05 | Replace the particle field's medium with instruments of light, the ten-channel grammar with the light grammar, and sculpting with pulling the result, for every lesson. Keep the world, the law, track clouds, the content language and the architecture | The pilot read as the standard diagram in dots (vision-review.md); sketches of matrices, backprop and decoding read with no legend |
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

## Related documents

- [the plan](superpowers/plans/2026-12-10-lesson-compositions.md): **start here**, the only plan; its task list is [build/QUEUE.md](build/QUEUE.md).
- [the design](superpowers/specs/2026-12-10-lesson-compositions-design.md): every lesson its own picture.
- [plates-direction.md](plates-direction.md): the medium and the reader-facing wording.
- [build/RULES.md](build/RULES.md): the rules for the local build agent.
- [classroom-quiz.md](classroom-quiz.md): the quiz's design notes.
- [../README.md](../README.md) and [../CONTRIBUTING.md](../CONTRIBUTING.md):
  development, structure, the quality bar.
