# Light sketches

Standalone prototypes for the "instruments of light" direction proposed in
[docs/vision-review.md](../../docs/vision-review.md). They test the visual
language, not the engine: each is one self-contained HTML file, not part of
the site build. Judge them against the bar in the review: no legend needed,
not available elsewhere, the same cue means the same on the next lesson.

| File | Lesson | Tests |
| --- | --- | --- |
| `matrices.html` | Matrices as transformations | Pull the result (pin points), a neuron sees a shadow, brightness is volume, nested shadows |
| `backprop.html` | Chain rule and backprop | A train of lenses, the reader's pull flowing back as light, a vanishing pull, a shut shutter |
| `sampling.html` | Sampling and decoding (LLMs) | A fixed budget of light, temperature as focus, photons as continuations, top-p as an iris |

Preview: `node sketches/serve.mjs` from the repo root, then open
http://localhost:3100/light/.

## Shared rules (every sketch)

### File

- One self-contained HTML file in this folder: inline CSS and JS, no network
  requests (no CDNs, web fonts or images), no libraries. Plain Canvas 2D.
- Full-bleed stage: one `<canvas>` filling the viewport (`100vw` by `100dvh`),
  `devicePixelRatio`-aware (cap at 2), redrawn on resize. Works from 360 px
  phones to large desktops, in Chrome, Safari and Firefox.
- One `requestAnimationFrame` loop, paused while `document.hidden`. Photon
  state in typed arrays (`Float32Array`). Smooth (60 fps) on a laptop.
- Structure the script in sections: constants, maths (pure functions), photon
  pool, rendering, interaction, observations, UI. No console errors.

### Palette (sRGB versions of the site's Night Observatory tokens)

| Token | Value |
| --- | --- |
| void (background) | `#030713` |
| ink | `#eef1f8` |
| ink muted | `#b3bccc` |
| ink faint | `#808aa0` |
| line | `rgba(200, 210, 235, 0.12)` |
| linear algebra (cyan) | `#4cdbe3` |
| classical ML (coral) | `#ff898c` |
| deep learning (violet) | `#ad9cff` |
| calculus (lime) | `#cedd46` |
| LLMs (periwinkle) | `#69bfff` |
| probability (amber) | `#ffb95b` |

Fonts: serif `"Iowan Old Style", "Palatino Linotype", Palatino, "Times New
Roman", serif` for titles; sans `ui-sans-serif, system-ui, sans-serif` for
body; mono `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace` for
overlines and readouts.

### Light

- Everything in the world is drawn as light: `globalCompositeOperation =
  "lighter"` (additive). Each photon is a small pre-rendered sprite (an
  offscreen canvas with a soft radial falloff, one per colour) drawn with
  `drawImage`. Overlapping photons add up, so a crowded region glows brighter,
  and complementary colours (cyan + coral, violet + lime) add up to white.
- Tune per-photon intensity so the resting state reads as medium brightness:
  there must be visible room both to dim and to blaze.
- Non-light objects (lenses, blades, screens, rings) are thin strokes in ink
  faint or ink muted, drawn with normal compositing. Keep them sparse.

### The law: nothing created, nothing destroyed

- One fixed pool of photons per sketch, made once at load. After that no
  photon is created or removed, and every photon is drawn every frame.
- Alpha never carries existence: nothing fades in, fades out or is hidden at
  low alpha. A photon's own intensity is constant (it may change colour only
  when it takes a role, as described in a spec). A region looks brighter or
  dimmer only because more or fewer photons are there.
- Photons that have no job rest as **haze**: a faint starfield of the same
  pool (ink faint colour, small, low intensity but clearly visible) drifting
  slowly across the whole stage. Shapes and beams borrow photons from the haze
  and give them back. Whenever something needs photons, they visibly fly in
  from somewhere (usually the nearest haze); whenever it lets them go, they
  visibly fly away and become haze again.
- Between observations, photons move (ease about 0.9 s) from where they are to
  where they are needed. No teleporting.
- `prefers-reduced-motion: reduce`: photons jump to their new places instead
  of flying, and haze does not drift. Still never fade.

### No legend

- No key, legend or caption on the stage explaining what a colour or effect
  means. If a cue needs a caption, the cue is wrong. In-world labels are
  allowed only for real objects the reader must name (a token word, a target
  ring) and are tiny (11 to 12 px).
- No dials, gauges, sliders or control panels. The reader acts in the world.
  A spec may allow one small numeric readout in the card (an observer's
  instrument).

### Observation card (the HUD, outside the law)

- Normal DOM over the canvas, bottom left, `max-width: 360px`, 16 px from the
  edges; on screens narrower than 640 px it spans the bottom edge.
- Background `rgba(10, 16, 32, 0.82)`, 1 px border in line colour, radius 12 px,
  padding 16 px.
- Contents: a mono overline in ink faint ("Observation 01 / 04"), a serif title
  (22 px, ink), one to three short present-tense sentences (14 px, ink muted),
  a challenge line in mono 13 px starting "→ " that becomes "✓ " (in the
  sketch's accent colour) once met and stays met, an optional readout line if
  the spec allows one, and Back / Next buttons (pill outline buttons, ink muted,
  13 px; Next on the last observation is disabled).
- Top left of the page: "Sketch · <lesson name>" in mono 12 px ink faint, and a
  link "← All sketches" to `./`.
- The observation number lives in the URL hash (`#2`), so a reload keeps it.

### Input

- Pointer events (mouse, touch, pen); `touch-action: none` on the canvas.
- The canvas is focusable (`tabindex="0"`) and every drag has the keyboard
  alternative given in the spec. Give the canvas an `aria-label` that says what
  the stage shows, and put a visually hidden live region in the card that
  states what changed after each interaction in words (for screen readers).

### Before you finish

- Extract the inline script and run `node --check` on it.
- Put the pure maths in one block of functions with no DOM access, copy them
  into a scratch test file outside the repo, and check them with plain
  `node:assert` (the spec lists what to test).
- Do not use the browser tools: the lead reviews the sketches visually.
- Do not touch any other file in the repo and do not commit.
- Report: what you built, how each challenge is detected, every place you
  simplified the spec, and anything you are unsure renders well.

## `matrices.html`: Matrices as transformations

Accent cyan `#4cdbe3`, counter coral `#ff898c`. Pool: 2,400 photons.

**World.** 3D data coordinates `p`. A 3×3 matrix `A` (starts at the identity)
maps data to world: a data photon's target is `A·p`. Displayed positions follow
targets through a light spring (about 120 ms) so space feels elastic. Camera:
orthographic, no yaw, pitched down 18°, scale `s` = 0.3 × min(viewport width,
height) pixels per unit, origin at 45% of the viewport height. Because the
camera has no yaw, a photon's screen x is exactly `cx + s·(A·p).x`. Depth cue:
sprite radius 0.85× to 1.15× by depth. The reader never orbits; they act on
space. The origin is marked by a tiny ink-faint cross.

**Data.** Two slabs: 1,000 cyan and 1,000 coral photons, uniform in boxes
1.8 × 1.8 × 0.25 that share a tilted normal `n = normalize(0.55, 0.75, 0.37)`,
centred at `+0.22·n` (cyan) and `−0.22·n` (coral). The other 400 photons are
haze (screen space, not affected by `A`).

**Maths to test.** `solveA(Aold, P, T, w, λ)`: the minimiser of
`Σ wₖ |A pₖ − tₖ|² + λ |A − Aold|²`, which is
`A = (Σ wₖ tₖ pₖᵀ + λ Aold)(Σ wₖ pₖ pₖᵀ + λ I)⁻¹`. Test: with one point and
small λ the point lands on its target; with three independent pinned points
and a fourth dragged, the pinned points stay within 0.01 of their targets.
Also test `det3`, `inv3` and the neuron accuracy function.

### Observation 1: Where three points go

- Text: "Two slabs of stars hang in space. Grab any star and drag it: all of
  space follows, because a matrix moves everything together. Tap a star to pin
  it."
- Challenge: "→ Pin three stars, then try to drag a fourth." Met when three
  pins exist and the reader has dragged an unpinned star by more than 40 px of
  pointer travel.
- **Pull the result.** Press on a data photon (nearest within 18 px of the
  pointer) and drag: its target `t` follows the pointer in the screen plane at
  its current depth. Each frame, `A ← solveA(A, P, T, w, 0.01)` where `P` holds
  the pinned points and the dragged point, `T` their targets (pinned targets
  are where they were when pinned), `w = 100` for pins and `1` for the dragged
  point. With three independent pins the dragged star can barely move: draw a
  thin ink-faint line from the pointer to the star so the gap is felt.
- A tap (press and release with under 6 px of travel) pins or unpins a star.
  At most three pins; a fourth tap unpins the oldest. A pinned star has a small
  ink-muted ring (observer marker).
- Keyboard: `R` resets `A` and the pins.

### Observation 2: A neuron sees a shadow

- On entry, `A` eases back to the identity and pins clear.
- Text: "A neuron reads one number: where each star lands along x′. The bar
  below is all it ever sees, the stars' shadow on one line."
- Challenge: "→ Turn space until the two colours part." Met when the neuron's
  accuracy is at least 0.99.
- **The screen.** A horizontal bar at 80% of the viewport height, as wide as
  70% of the viewport, centred: a faint line-coloured outline. Every data
  photon casts its light straight down onto it: a faint additive vertical ray
  (1 px, very low intensity) from the photon to the bar, and a short additive
  stripe on the bar (3 px wide, 26 px tall) at `x = cx + s·(A·p).x`. Where cyan
  and coral stripes overlap they add to white. A short dashed ink-faint tick
  marks x′ = 0 (the neuron's wall).
- Accuracy: a photon is called cyan when `(A·p).x > 0`; accuracy is
  `max(a, 1 − a)` over all data photons.
- **Turn space.** Drag anywhere that is not a photon: horizontal travel
  rotates space about the world vertical axis, vertical travel about the world
  horizontal axis (`A ← R·A`, 0.008 rad per px). Arrow keys turn 5° per press.
  Dragging a star still works as in observation 1.

### Observation 3: Brightness is volume

- On entry the 2,000 data photons fly into a solid block letter **F** in 3D,
  filled uniformly: stem 0.3 × 1.6, top arm 0.9 × 0.3, middle arm 0.65 × 0.3,
  all 0.5 deep, centred on the origin. The stem takes the 1,000 cyan photons,
  the two arms the 1,000 coral ones. `A` eases to the identity. The screen bar
  from observation 2 is not shown; its stripes and rays are not drawn (no
  photons are involved in it, so nothing needs to leave).
- Text: "The same light, through a different lens. Stretch space and the light
  spreads thin; squeeze it and the light gathers and blazes. Drag through zero
  and the F comes out backwards."
- Challenge: "→ Make it half as bright: det A = 2." Met when `|det A − 2| <
  0.1` for half a second.
- Readout (allowed): `det A = 1.00` in mono in the card.
- **Stretch.** Here `A = diag(sx, sy, sz)`. Horizontal drag changes `sx` by
  `dx / 150`, vertical drag changes `sy` by `−dy / 150`; the wheel (or a
  two-finger pinch) changes `sz`. Values may pass through zero to negative,
  clamped to [−2.5, 2.5]. Keyboard: arrows ±0.05 on `sx`/`sy`, Page Up/Down on
  `sz`. Sprite size never scales with `A`: brightness must come only from
  density. Near det = 0 the F flattens and blazes, and where stem and arm land
  on each other they turn white.

### Observation 4: Where flat walls end

- On entry the photons fly into a ball inside a shell: 800 cyan photons
  uniform in a ball of radius 0.45, 1,200 coral photons uniform in a shell
  between radius 0.9 and 1.0. The other 200 data photons return to the haze
  (they fly away; the haze then has 600). `A` eases to the identity. The screen
  bar, rays and stripes return.
- Text: "A ball inside a shell. However you turn or stretch space, the ball's
  shadow lands in the middle of the shell's. The neuron's wall can't do
  better than a coin toss."
- Challenge: "→ Turn space through half a turn and watch the middle stay
  white." Met when the total rotation the reader applied exceeds π.
- Input: turning as in observation 2; shift-drag (or two-finger drag)
  stretches along screen x and y as in observation 3.

## `backprop.html`: Chain rule and backprop

Accent violet `#ad9cff` (forward light), counter lime `#cedd46` (backward
light, the reader's pull). Pool: 2,400 photons.

**The bench.** A horizontal optical bench across the middle of the stage. On
the left a lamp; then `n` lenses evenly spaced; on the right a screen. The
value at each point is light intensity (never negative). The lamp sends
intensity `I₀ = 1`; after lens `k` the intensity is `Iₖ = Iₖ₋₁ · gₖ`. The output
is `y = Iₙ`. Draw each lens as a thin glass outline (ink faint) about 90 px
tall: convex (bulging) when `gₖ > 1`, concave when `gₖ < 1`, bulge depth
proportional to `|ln gₖ|`. A lens with `gₖ = 0` is a shut shutter: two short
solid ink-muted bars meeting in the middle.

**Forward light (the law).** Photons have states: haze, summoned (flying from
haze to a lens or the lamp in about 0.35 s), forward (moving right along the
beam at `v` ≈ 150 px/s, with a little vertical scatter within ±8 px), shed
(leaving the beam: a velocity up or down away from the bench that slows down,
then haze), and resting (on the screen or against a shutter). With `ρ` photons
per pixel of beam at intensity 1 (tune it, about 0.1):

- The lamp summons haze photons at rate `ρ·v·I₀`; summoned photons turn violet
  as they fly in and join the beam at the lamp.
- When a forward photon reaches lens `k` with `gₖ < 1`, it passes with
  probability `gₖ`, else it is shed. With `gₖ ≥ 1` it passes, and the lens
  adds `gₖ − 1` to a credit; while the credit is at least 1 the lens summons the
  nearest free haze photon, which joins the beam just after the lens (credit
  −1).
- At the screen a photon rests on the screen surface for about 0.4 s at the
  point it hit (a bright patch builds up), then drifts off as haze.
- At a shut shutter photons rest against it for about 1 s, then leave as haze.
- If no haze photon is free, a summon waits. Never create one.

So the density, and the brightness, of each beam segment shows `Iₖ`.

**Backward light (the pull).** While the reader pulls, lime photons flow
right to left along a lane 14 px below the forward beam, starting at the
screen, by the same rules mirrored: intensity entering at the screen is
`Bₙ = 1` (scaled by how hard the pull is, see below), and after passing lens
`k` going left it is `Bₖ₋₁ = Bₖ · gₖ` (the same lens, the same factor). That is
the chain rule: the backward light reaching lens `k` from the right is
`Bₖ = Πⱼ₍>ₖ₎ gⱼ`. Lime photons that reach the lamp's end leave as haze.

**Learning.** While pulling, each lens changes by
`Δgₖ = η · Iₖ₋₁ · Bₖ · sign · dt` (forward light arriving at the lens times
backward light arriving at it), where `sign` is +1 when the output must get
brighter and −1 when dimmer, and `η` is tuned so a match takes about 2 to 4 s
of pulling on the five-lens bench. Clamp `gₖ` to [0.2, 3] (a shutter stays at
0). This is the true gradient `∂y/∂gₖ = Iₖ₋₁ · Πⱼ₍>ₖ₎ gⱼ`, so the lenses where
both lights are bright change most.

**The photometer.** The screen is split in two halves stacked vertically:
the top half receives the beam; the bottom half is lit by a reference: a
patch of resting photons whose density matches what the beam would produce at
intensity `y*` (calibrate: same `ρ`, `v` and rest time). When `y = y*` the two
halves look the same and their border vanishes, like a grease-spot photometer.
Draw no numbers on the stage.

**Maths to test.** Forward intensities, backward intensities, and that `Δgₖ`
matches a finite-difference derivative of `y` with respect to `gₖ` (relative
error under 1e-4).

### Observation 1: Light flows forward

- Five lenses, `g = [1.6, 0.6, 1.4, 0.8, 1.2]`. No reference on the screen yet.
- Text: "Light leaves the lamp and passes five lenses. A bulging lens gathers
  light and the beam after it glows brighter; a hollow one spills light and
  the beam dims. What reaches the screen is the product of all five."
- Challenge: "→ Reshape a lens and watch everything after it change." Met when
  any `gₖ` has changed by more than 0.3.
- Input: press a lens and drag up (gain up) or down; `g ← g·exp(−dy/120)`.
  Keyboard: Tab-like cycling with `[` and `]` selects a lens (a small ring
  marks it), arrows change its gain.

### Observation 2: Pull on the result

- Gains reset to the observation 1 values. The reference appears at
  `y* = 2·y`.
- Text: "The lower half of the screen shows the brightness you want. Press on
  the screen and hold: your pull travels back as the lime light, through the
  same lenses, and every lens shifts a little."
- Challenge: "→ Pull until the two halves match." Met when `|y − y*| < 0.04·y*`
  after the reader has pulled.
- Input: press and hold on the screen to pull (sign from comparing `y` with
  `y*`). Dragging up or down while holding moves `y*` (`y* ← y*·exp(−dy/150)`),
  and the reference patch's photons visibly gather or leave. Keyboard: Space
  held pulls; Up/Down move `y*`.

### Observation 3: A long train goes dark

- Twelve saturating lenses (drawn frosted: the outline plus a few hatch
  strokes), each `g = 1.15`, closer together and shrunk in height on a phone.
  Forward: `Iₖ = tanh(gₖ · Iₖ₋₁)`, so the light settles near 0.6 and reaches the
  screen. Backward: `Bₖ₋₁ = Bₖ · gₖ · (1 − Iₖ²)`, about 0.74 per lens. Update:
  `Δgₖ = η · Iₖ₋₁ · (1 − Iₖ²) · Bₖ · sign · dt`. `y* = 0.75`.
- Why saturating: with plain lenses of equal gain, `Iₖ₋₁ · Πⱼ₍>ₖ₎ gⱼ` is the
  same for every lens, so every lens would move equally. A vanishing gradient
  needs the forward light to survive while the slopes shrink, which is what a
  saturated layer does.
- Text: "Twelve lenses that saturate: each passes light, but a change in the
  light barely changes what comes out. The forward light still reaches the
  screen, but your pull shrinks at every lens on its way back, and the first
  lenses hardly move. This is a vanishing gradient."
- Challenge: "→ Pull for a few seconds and watch the first lens." Met after two
  seconds of pulling in total.

### Observation 4: A shutter is shut

- Back to five lenses with `g = [1.6, 0.6, 1.4, 0.8, 1.2]`, but lens 3 is a
  shut shutter (`g = 0`). `y* = 1`.
- Text: "One lens is a shut shutter, like a unit stuck at zero. No light gets
  through, and none of your pull gets back: the lenses before it never move.
  Tap the shutter to open it."
- Challenge: "→ Open the shutter, then pull until the halves match." Met when
  the shutter is open and the halves match as in observation 2.
- Input: tap the shutter to open it (it becomes a lens with `g = 1`).

## `sampling.html`: Sampling and decoding

Accent periwinkle `#69bfff` (the light), counter amber `#ffb95b` (samples
landing on the plate). Pool: 2,800 photons.

**The scene.** At the top centre, a serif sentence in ink: "The cat sat on
the ___". Below it a lamp (a small bright knot of photons). From the lamp,
twelve beams fan down to twelve slots in a row at about 62% of the viewport
height; under each slot its word in mono 12 px ink muted. Below the slots, a
plate: twelve columns where samples stack.

Words and logits: mat 3.2, floor 2.5, sofa 2.1, bed 1.9, chair 1.7, rug 1.5,
roof 0.9, table 0.8, window 0.4, keyboard 0.2, moon −0.5, piano −0.9. Layout:
the most likely word in the centre, then alternating right and left by
falling probability (at T = 1), so the bright words sit in the middle and an
iris can open from the centre. The layout never changes.

**Light.** `pᵢ = softmax(logitᵢ / T)`. 1,400 photons form the beams. Beam `i`
holds `round(1400·pᵢ)` photons (largest-remainder rounding so the total stays
exactly 1,400), spread along its path from lamp to slot, each shimmering
slowly along the path (no flow, so nothing has to wrap around). When the
probabilities change, surplus photons in over-full beams re-route to
under-full ones: they slide across, easing from their path to the new one, so
the reader sees light leave one word for another. Brightness of a beam and of
its slot is then `pᵢ`.

**Samples.** 800 photons are reserved for sampling and rest as haze when not
in use; the other 600 are plain haze. A sample is one of the reserved haze
photons: it flies to the lamp, then down beam `i` chosen with probability
`pᵢ` (amber while it travels), and lands in column `i` of the plate, stacking
upward from the plate in a tidy grid (4 px cells, 3 per row). The blank in the
sentence shows the word of the latest sample. "Clearing the plate" sends the
landed photons back into the haze (they rise and drift off).

**Maths to test.** Softmax (sums to 1, temperature limits), largest-remainder
allocation (sums to the total, each count within 1 of the exact share), the
top-p set (the smallest set of words, taken in order of probability, whose
total is at least `p`), and that sampling 100,000 times gives frequencies
within 0.01 of `p`.

### Observation 1: A fixed budget of light

- T = 1, logits as listed.
- Text: "The model has one lamp's worth of light to share among the words it
  could say next. Each beam's brightness is that word's probability."
- Challenge: "→ Pull a word brighter and watch where its light comes from."
  Met once any logit has changed by more than 1.5.
- **Pull the result.** Press a slot or its beam and drag up to brighten it
  (`logitᵢ += −dy/60`), down to dim. Photons visibly move between beams.
  Keyboard: `[`/`]` select a word, Up/Down change its logit.

### Observation 2: Temperature focuses the beams

- Logits reset; T stays where the reader leaves it.
- Text: "Temperature focuses the light. Cool it and the light gathers into the
  likeliest word; heat it and the light spreads over every word."
- Challenge: "→ Focus nearly all the light on one word." Met when the largest
  `pᵢ` exceeds 0.95.
- Readout (allowed): `T = 1.00` in mono in the card.
- Input: drag horizontally on the lamp or anywhere above the slots:
  `T ← T·exp(dx/200)`, clamped to [0.05, 4]. The lamp's knot visibly tightens as
  T falls. Keyboard: Left/Right.

### Observation 3: Each photon is one continuation

- Text: "Each photon that leaves the lamp is one thing the model might say.
  Press and hold on the plate to let them fly: one by one the plate develops
  into the picture of the beams."
- Challenge: "→ Expose 200 photons and compare the plate with the beams." Met
  at 200 samples since this observation began.
- Input: press and hold on the plate (or Space) to fire samples, starting at
  8 per second and speeding up to 60 per second while held. `C` or a tap on the
  plate while not holding clears it. When the 800 reserved photons are all on
  the plate, firing stops until it is cleared.

### Observation 4: Top-p is an iris

- Logits and T reset; the plate clears.
- Text: "Top-p sampling keeps the likeliest words until they hold p of the
  light. Here it is an iris: close it and the blocked beams bounce back into
  the words that remain, so those grow brighter."
- Challenge: "→ Close the iris until only three words get light." Met when
  exactly three words are admitted.
- Readout (allowed): `p = 0.90` in mono in the card.
- **The iris.** Two blades (solid void-coloured shapes with an ink-muted edge)
  close in from left and right just above the slots. The opening always
  snaps to slot boundaries: it admits exactly the top-p set (which, by the
  layout, sits in the centre; if the set is not contiguous in the layout, the
  opening covers the outermost admitted slot and blocked slots inside it get a
  small blade of their own). Light of blocked words is re-routed into admitted
  words in proportion to their probabilities, so their beams brighten
  (renormalisation). Photons that re-route visibly bend away from the blade.
- Input: drag horizontally on the iris (or anywhere below the lamp) to change
  `p` between 0.05 and 1 (`p ← p + dx/400`). Samples (hold on the plate) land
  only in admitted columns. Keyboard: Left/Right.
