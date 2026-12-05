# Noise to Meaning: project record

A living document. It says what the project is, what has been decided and
why, and where it is going. Update it whenever a decision is made or
reversed: add a row to the decision log, change the direction section, and
bump the date below. Detailed specs live in their own documents and are linked
from here; this page should stay readable on its own.

Last updated: 2026-12-05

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
| Visualisations | Moving from per-lesson SVG and canvas figures to one persistent WebGL particle field. One lesson (matrices as transformations) is converted, as a pilot. |
| The law | Built into the engine (borrow, release, track clouds) and the pilot, with its cues. Not yet judged on a phone or a projector. |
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
6. **Sculpt, with physical intuition.** Reshape the object itself; things have
   mass, momentum and light.
7. **The world is the page.** Full-bleed WebGL with a game-style HUD on top,
   not a page with a figure box.
8. **One grammar.** Each visual channel means one thing on every page.
9. **The law:** nothing is created, nothing is destroyed (below).

## The direction

### One world, from noise to meaning

The whole site is one particle field. Noise is its resting state (a deep 3D
nebula), and each lesson is a meaning the field condenses into. The field
never unmounts: moving between pages makes the particles flow from one form to
the next, and the camera glides through the nebula. "From noise to meaning"
stops being a tagline and becomes the navigation.

### The law

A visit has a fixed pool of particles. Everything visible borrows from it and
gives the particles back:

- Nothing fades in or out, ever. Not even for reduced motion, where particles
  jump instead of flying.
- Every arrival has a visible source: the nearest haze, the lattice, or the
  lesson's track cloud.
- Collapse is merging: points land on one spot, the count is kept, identity
  is lost, and the loss is shown.
- The HUD, observation log and codex are the observer's instruments, outside
  the law.

This is what makes the site different from other particle and maths
animations, and it suits the subject: determinants, probability, softmax,
attention, diffusion and transport are all about conserving something.

### Channel grammar

| Channel | Means |
| --- | --- |
| Position | The value |
| Density (brightness of a region) | Measure: volume, probability, weight |
| Hue, accent against counter | Identity: class, token, source |
| Inside against outside colour | Sign or orientation |
| Flicker | Error |
| Jitter | Uncertainty, temperature, noise |
| Trails | Change over time |
| Sparks | Information lost |
| Ripple | A threshold crossed (rare) |
| Size | Held in reserve |

### Track clouds

Each track has its own tinted cloud in the nebula. A lesson borrows its
particles from its track's cloud and returns them when the reader leaves.
Home and the atlas become maps of the clouds.

### Lesson content

Lessons are rewritten for the field, not ported:

- **Subject:** data a layer reshapes. Every lesson shows its idea acting on
  data.
- **Voice:** an observation log. Short present-tense notes, a challenge per
  observation, and live notes that react to what the reader did.
- **Interface:** an instrument HUD of gauges, dials and switches, not web
  forms.
- **Maths:** the equation of the moment condenses from particles on stage;
  the rest lives in a codex drawer.
- **3D:** full 3D where the idea allows, with a guided camera per step and
  free orbit and zoom on top.

The full spec, architecture and conversion steps are in
[world-vision.md](world-vision.md).

## Roadmap

In order. Each step is judged before the next starts.

1. ~~**The law in the engine.**~~ Done 2026-12-05: forms release particles,
   and an allocator draws them from the track cloud or the nearest haze.
2. ~~**Track clouds**~~ Done: eight fixed clouds, one per track.
3. ~~**The pilot obeys the law.**~~ Done: ghost, wall, spare particles and
   background dimming fixed.
4. ~~**The pilot's cues.**~~ Done: conserved ink, inside out, null-space
   beam, sparks, wall ripples, equations from haze.
5. **Judge the pilot.** On desktop, phone and a projector. Then lock the
   grammar.
6. **Home and atlas** as maps of the track clouds; the home hero's 2D canvas
   becomes part of the field.
7. **Convert the live lessons**, track by track.
8. **Build the planned lessons** directly as field lessons (LLMs and
   optimisation first need their own forms; the optimisers lesson needs a
   loss surface).
9. **Merge the redesign** once the converted site meets the quality bar and
   the budgets.

## Decision log

Newest first. When a decision is reversed, add a new row; do not edit the old
one.

| Date | Decision | Why |
| --- | --- | --- |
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

- The layout of the eight track clouds, and how a lesson shows inside its
  cloud on the atlas.
- Whether points very close to the camera keep softening (observer optics) or
  are pushed aside instead.
- On phones the stage takes touches for orbiting, so the page scrolls only
  outside it. Is that acceptable?
- The particle count is fixed per device (9k, 14k or 20k). A GPU path would
  allow far more if a lesson needs them.
- How LLM lessons (tokens, attention) map onto the grammar: size is held in
  reserve for attention weight.
- On phones a lesson's form borrows nearly the whole pool (about 8,960 of
  9,000), so the nebula all but empties while a lesson shows. Is that the
  right look, or should forms thin themselves on small devices?
- The track clouds are faint haze; whether they should read more strongly as
  landmarks will be clearer once home and the atlas use them.

## Related documents

- [world-vision.md](world-vision.md): the field's full spec, architecture,
  pilot and conversion steps.
- [remaining-lessons.md](remaining-lessons.md): the lessons still to build.
- [classroom-quiz.md](classroom-quiz.md): the quiz's design notes.
- [../README.md](../README.md) and [../CONTRIBUTING.md](../CONTRIBUTING.md):
  development, structure, the quality bar.
