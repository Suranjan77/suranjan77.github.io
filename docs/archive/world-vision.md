# The field: visualisation vision

Agreed 2026-12-05. Replaces the per-lesson SVG/canvas figures.

> **Partly superseded, 2026-12-05.** The medium (a particle field of dots), the
> channel grammar, sculpting as the core verb, particle equations (`glyphs.ts`),
> and the pilot's cues (sparks, the inside-out skin, the null-space beam,
> flicker, ripples) are replaced by instruments of light: see
> [light-plan.md](light-plan.md) and [vision-review.md](vision-review.md). Still
> in force: one persistent world, the law, track clouds, the observation-log
> content language, and the engine foundation (`FieldForm` extended by
> `OpticalForm`, the allocator, the camera, the HUD).

## The idea

The whole site is **one particle field**: tens of thousands of points of
light. Noise is its resting state, and each lesson is a *meaning* the field
condenses into. The field never unmounts. Moving between pages makes it flow
from one form to the next: a Gaussian cloud loosens, streams, and settles into
a grid of vectors, a loss surface, a network or an image.

"From noise to meaning" stops being a tagline and becomes the navigation.

## Principles

1. **Awe and touch together.** Every scene is beautiful at rest *and* the
   visitor's hands are on the maths. No figure is play-and-watch only.
2. **Sculpt.** The core verb is reshaping the object itself: pull the fabric
   of space, drag data, push and pull a surface. The model reacts live.
3. **Physical intuition.** Things have mass, momentum, inertia and light.
   Optimisers roll, eigenvectors resonate, probability pools like liquid.
4. **The world is the page.** Full-bleed WebGL. Lesson text, maths, steps and
   controls are a game-style HUD layered over the world, not a page with a
   figure box in it.
5. **One grammar.** Every visual channel means one thing everywhere (see
   [Channel grammar](#channel-grammar)), and nothing breaks
   [the law](#the-law). Night Observatory tokens drive every colour.
6. **Teaching first.** Each lesson has one reveal that the field makes
   unmistakable; the spectacle serves it.

## The law

**Nothing is created, nothing is destroyed.** Agreed 2026-12-05. This is the
thing that sets the field apart from the hundreds of particle demos and maths
animations that fade things in and out: here every point of light is
accounted for.

- **A fixed pool.** A visit has one pool of particles (the device's
  capacity). Every visible thing borrows from the pool and gives its particles
  back. Things arrive, gather, part and leave; they never appear or vanish.
- **No fading, ever.** Alpha never carries existence: nothing fades in, fades
  out or is hidden at zero alpha. Brightness may carry a channel (density,
  flicker), but a particle in the pool is always visible at its own glow.
  This holds for reduced motion too: there particles jump to their new place
  instead of flying, and still never fade.
- **Every arrival has a source.** A wall, an equation or a ghost is built from
  particles that were visibly somewhere else a moment before: the nearest
  haze, the lattice, or the lesson's track cloud. When it is done they return
  to where they came from.
- **Collapse is merging.** When a map loses information, points land on the
  same spot. The count is kept and identity is lost, and that loss is shown
  (sparks, below), not hidden by removing points.
- **The observer is outside the law.** The HUD, the observation log, the codex
  and the DOM handles are the observer's instruments, not part of the world;
  they may open and close normally. So are the camera's optics: points too
  close to the lens soften so they do not blind the view.

Why it fits AI maths: much of it *is* conservation. A determinant is how much
a fixed amount of ink spreads or squeezes; probability always sums to one;
softmax and attention redistribute a fixed budget of weight; diffusion moves
mass without making any; optimal transport is literally moving a pile. Under
the law the field shows these for free instead of illustrating them.

## Channel grammar

One meaning per channel, on every page. A lesson may leave a channel unused,
but it may not reuse it for something else.

| Channel | Means | Example |
| --- | --- | --- |
| Position | The value itself | A data point after the layer |
| Density (brightness of a region) | Measure: volume, probability, weight | The unit cube's ink thinning as det grows |
| Hue, accent against counter | Identity: class, token, source | The two slabs |
| Inside against outside colour | Sign or orientation | The cube turned inside out when det < 0 |
| Flicker | Error | Points the readout gets wrong |
| Jitter | Uncertainty, temperature, noise | Sampling temperature, diffusion noise |
| Trails | Change over time | A point's path during a morph |
| Sparks | Information lost: identities merging | Two classes landing on one spot when det = 0 |
| Ripple | A threshold crossed (rare) | A point crossing the wall |
| Size | Held in reserve | Attention weight, later |

Density, not alpha: because the pool is fixed, a region looks brighter when
more particles crowd into it, and dimmer when they spread out. Individual
particles keep their glow.

## Track clouds

The nebula has a geography. Each of the eight tracks has its own cloud,
tinted with its `--color-track-*` token, at a fixed place in the nebula. A
lesson borrows its particles from its track's cloud, and when the reader
leaves, they drift home. Visiting many lessons of one track visibly thins and
restores the same cloud; moving between tracks flies the camera between
clouds.

This also answers what home and the atlas are: maps of the clouds. The atlas
can frame all eight with each lesson as a knot inside its cloud, and home can
open on the whole nebula before the reader picks a direction.

## Decisions

| Question | Decision |
| --- | --- |
| Medium | WebGL everywhere (three.js) |
| World | One continuous, persistent world |
| Metaphor | Noise → meaning particle field |
| Page layout | Full-bleed world, lesson UI as HUD |
| Interaction | Sculpt + physical intuition |
| Weak devices | WebGL required, no 2D fallback (adaptive quality still worth doing cheaply) |
| Sound | None |
| Audience | Self-learners and classrooms (projectors, laptops, phones) |
| Rollout | Pilot first, judge, then lock the grammar |
| Pilot lesson | Matrices as transformations |
| Dimensions | 3D, not flat: lessons use full 3D where the idea allows (the pilot is 3×3) |
| Camera | Guided pose per observation, free orbit and zoom on top, eases back on step change |
| Reach of 3D | Whole world: the resting field is a deep 3D nebula, and each page has its own camera heading, so navigating glides through it |

## Architecture sketch

- `FieldCanvas` lives in the site layout, outside the route tree, so it
  survives client-side navigation. One renderer, one particle system (GPU
  instanced points, positions as targets in textures/attributes).
- Each lesson registers a **form**: target positions/colours for the
  particles, plus its own interaction handlers and overlays. Navigation
  tweens the field from the old form to the new one.
- Lesson pages render HUD panels (title, step track, maths, controls) over the
  canvas. Lesson state still lives in `useUrlState`. Models stay pure and
  tested (`model.ts`).
- The camera (`src/features/field/camera.ts`, pure and tested) orbits a pivot
  on screen with `setViewOffset`, so the pivot keeps its screen position and
  the flat page view is exactly yaw 0, pitch 0, zoom 1. A form may supply
  `pose()`; otherwise the camera rests on the page's own heading with a slow
  sway. The handle offers `project` and `unprojectAt` for DOM overlays and for
  dragging a point across the screen at its depth.
- Reduced motion: transitions cut instead of flowing (particles jump, never
  fade); no idle drift.
- Static export and per-page JS budgets still apply; three.js loads once.

## Content language

Reusing the old lesson content and pictures inside the field did not work: it
read as an old page on a new background. Field lessons are rewritten, not
ported. Decisions (2026-12-05):

| Question | Decision |
| --- | --- |
| Subject | Data a layer reshapes: every lesson shows its idea acting on data, so the maths is always about something. |
| Voice | Observation log: short present-tense field notes, a challenge per observation (→, ✓ when met), and live notes reacting to what the reader just did. |
| Interface | Instrument HUD: gauges, dials, latching switches and glyph buttons (`src/viz/kit/instrument.tsx`), no web-form sliders or pills. |
| Maths | Into the world: the equation of the moment condenses out of particles on the stage (`src/features/field/glyphs.ts`); the full maths, AI notes, simplifications and reading live in a codex drawer. |

## Pilot: matrices as transformations

A 3×3 layer reshaping two classes of data in 3D. Two slabs float in a lattice
of light; drag the tips of î′, ĵ′ and k̂′ (each slides across the screen at its
depth) and all of space follows; drag empty space to orbit, scroll or pinch to
zoom, double-click for the guided view. A readout neuron behind a wall at
x′ = 0 calls each point by its side, and the points it gets wrong flicker. Six
observations: the basis; aiming the wall (separability); det as volume;
det = 0 flattens space (no inverse); A·B against B·A (the other order as a
ghost cloud); and a ball inside a shell that no wall can split, which
motivates a nonlinearity.

### Matrices under the law (built 2026-12-05)

The pilot was built before the law, and broke it in four places. All four are
fixed, and the cues below are built (`form.ts`, tested in `form.test.ts`). The
audit, for the record:

| Where | What it does now | Under the law |
| --- | --- | --- |
| `form.ts`, ghost cloud | Alpha 0 when not composing | Ghost points sit exactly on their data points (one point to the eye). When AB ≠ BA they split away, so the disagreement is visible as parting |
| `form.ts`, wall | Alpha 0 before the readout step | Wall particles live in the lattice dust; on step 2 they gather into the plane x′ = 0, and later they disperse back into the dust |
| `form.ts`, spare data slots | Alpha 0, parked at the origin | Spare slots are released to the pool (noise) instead of being claimed |
| `engine.ts`, noise under a form | Dimmed to 45% | The nebula recedes in depth behind the stage, so it reads quieter through size and density, not alpha |

Kept: the noise twinkle (jitter, never near zero) and the error flicker
(flicker = error).

Engine work the law needs, shared by every lesson (built: `allocate.ts`,
`FormFrame.free`, `FieldForm.source`):

1. **Release.** A form can give slots back each frame (a free mask or a
   `count` that changes), and the engine hands them to the noise without a
   jump.
2. **A spatial allocator.** Today a form takes particles 0 … count−1, which
   come from all over the nebula. Instead, slots are matched to particles by
   source: a layer's slots draw from its track cloud, and a temporary shape
   (wall, equation) draws from the particles nearest to where it will form.
   The matching is stable while the form lives, so particles do not swap.
3. **Track clouds** in `noise.ts`: eight clouds at fixed places, tinted by
   track, replacing the nine random ones. The lesson's form borrows from its
   cloud first.

Visual cues the law makes possible in this lesson:

- **Conserved ink (det).** The unit cube's fill is a fixed number of
  particles, so its brightness falls as 1/|det| on its own: stretch the cube
  and it thins, squeeze it and it glows. Make the fill strong enough to read,
  and keep a faint reference cube (the identity) built from the lattice, so
  the two densities can be compared.
- **Inside out (det < 0).** The cube's skin has an inside colour and an
  outside colour. When det crosses zero the cube passes through flat and comes
  back with the colours swapped.
- **Collapse (det = 0).** Points merge onto the image plane, line or point. A
  faint beam along the null space shows the direction that was crushed, and
  sparks rise where points of different classes land on the same spot: the
  information lost. Sparks come from a small reserved pool and return to it.
- **Threshold ripple.** A point crossing the wall sends a small ripple along
  the wall plane. Rare, so it keeps its meaning.
- **Equations from haze.** Each step's equation gathers from the haze nearest
  its place on screen and dissolves back into it when the step changes; when
  no equation is shown, those particles are ordinary haze, not dim dust.

How it was built, and what it taught:

- The engine reorders its particle arrays when a form arrives, so the
  borrowed particles sit in the form's slots and the frame loop stays as
  cheap as before. Each particle carries its own home in the nebula, so a
  released particle simply drifts home.
- Pairing particles with slots along a Hilbert curve keeps neighbours
  together: a cloud unfolds into a shape instead of crossing itself.
- The skin's layers step off each face along the face's cofactor normal,
  which is continuous through det = 0. When det < 0 that normal points into
  the box, so the inside layer really ends up outside; the brighter layer is
  whichever is geometrically outside. Nothing checks the sign of det.
- The sparks found a content bug: the old Flatten preset crushed space along
  the slabs, so the classes stayed 0.61 apart and nothing merged, while the
  observation said they land on the same spots. The preset now crushes
  straight across the gap (its rows are both at right angles to the slabs'
  normal). Flattening along another direction is a lesson in itself: the
  live note says space went flat but the classes survived.

## Status

Built (2026-12-05):

- `src/features/field/`: the engine (`engine.ts`, lazy-loaded three.js, about
  129 KiB gzip once per visit), spring physics (`physics.ts`), resting noise
  (`noise.ts`), the form contract (`types.ts`), text as particle targets
  (`glyphs.ts`), and `FieldProvider` with `useField` and `useFieldForm`,
  mounted in the site layout.
- HUD lessons: `LessonHud` (page frame, observation log, codex drawer),
  `LessonCodex` (the server-rendered reference half), `HudSceneLayout` (a
  scene's stage and panel), `useLessonSteps` (step state and the scene's
  `report({met, notes})`) and `src/viz/hud.ts` (the list of HUD lessons).
- Pilot: `matrices-as-transformations` (`data.ts`, `form.ts`, `Scene.tsx`).
- The law: `allocate.ts` (which particles a form borrows, and where from),
  release through `FormFrame.free`, eight fixed track clouds in `noise.ts`,
  and the nebula receding in depth instead of dimming.

## Converting a lesson to the field

1. Write `form.ts` next to the model: a pure `FieldForm` that writes targets,
   colours, sizes and alphas in viewport CSS pixels for `count` particles.
   Lay it out within any `budget` (the device's `capacity`: 9k, 14k or 20k).
   Obey the law: never hide a slot with alpha; mark it in `frame.free`
   instead, and give shapes that come and go their own `source` group so they
   gather from the haze nearest them.
2. Test it in `form.test.ts`, with no DOM and no three.js.
3. Rewrite `Scene.tsx` on `HudSceneLayout`: the surface handles input and
   accessible handles; `useFieldForm(form, surfaceRef)` shows the form while
   the stage is on screen and releases it back to noise when it isn't.
4. Give each step a challenge and report it: call `report({ met, notes })` from
   `useLesson()`; latch `met` per step, and log notes only after the reader
   has touched something (not when a link restores state).
5. Rewrite the lesson's steps in the observation-log voice, and pick a short
   equation per step to condense on the stage.
6. Add the slug to `src/viz/hud.ts` and set the lesson's `technique` to "webgl".

## Open questions

- Home and atlas as maps of the track clouds (see [Track clouds](#track-clouds)):
  the layout of the eight clouds, and how a lesson shows as a knot inside one.
  The home hero still runs its own 2D canvas over the nebula, which breaks the
  law (its points are not in the pool) and should become part of the field.
- Whether the lens softening (points very near the camera) stays as observer
  optics, or is replaced by a near clip that pushes points aside.
- On phones the stage takes touches for orbiting, so the page scrolls only
  outside it.
- The optimisers lesson: a loss surface as a field form (the earlier
  standalone three.js terrain draft was dropped because it ran its own renderer).
- The particle count is fixed for each device. An optional GPU path (positions
  in textures) would allow far more particles if a lesson needs them.
