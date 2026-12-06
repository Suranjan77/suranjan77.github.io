# Review: the field, and what would make it ours

5 December 2026. Written as a proposal; adopted the same day. The plan for
every lesson is [light-plan.md](light-plan.md).

## Verdict

The pilot is well made, and the law is a real idea. But the reader still sees
the standard picture of each idea, drawn in glowing dots. So far the site is
unique in how it renders and in rules about the rendering, and a reader can
see neither. To be ours, the change has to be in what the picture *is* and
what the hand *does*.

Recommended: keep the world, the law and the content language. Change the
medium from dots in space to **light on an optical bench**, and the core verb
from setting parameters to **pulling the result**.

## Keep

- The law. With light it becomes physics rather than a house rule (below).
- One persistent world across pages, and the camera module.
- Data first: every lesson shows its idea acting on data.
- The observation log, challenges, live notes and the codex.
- Pure, tested models and forms.

## Why it still reads as generic

1. **The picture is the textbook diagram.** A lattice, basis arrows you drag,
   a unit cube whose volume is det, space squashing flat at det = 0, AB against
   BA: that is 3Blue1Brown's *Essence of linear algebra*, chapters 3 to 6,
   which the lesson cites as its reference. Moving it into 3D particles changes
   the texture, not the idea.
2. **The medium is the stock WebGL showcase.** Particles morphing between
   shapes, text assembling from dust, a star-field nebula behind the page:
   these are the most common three.js demos. Under the law particles are
   borrowed and returned, but among 9,000 to 20,000 points nobody can see where
   one came from, so borrowing looks exactly like flying in. The law is
   invisible to the reader.
3. **3D point clouds are hard to read on a flat screen.** The two slabs read as
   two fuzzy blobs. The unit cube's ink thins as det grows, but projected
   density also changes with viewing angle and overlap, so the cue is weak.
   The ball inside the shell reads as scattered dots. Understanding comes from
   orbiting the camera, not from the idea.
4. **The cues need a legend.** The stage carries its own key ("flicker =
   neuron wrong"), and the observations explain each effect: sparks, the beam,
   the inner skin, ripples. A cue that has to be explained is decoration. The
   ten-channel grammar asks readers to learn a code across pages; most won't.
5. **The hand sets parameters, then reads numbers.** Drag the tip of î′, then
   read det on a dial and the score on a gauge. The dials are numbers in a
   costume. The panel has more than a dozen controls (a morph slider, five
   presets, six view buttons, compose switches), so attention goes to a control
   panel rather than the world.
6. **Dragging in 3D is fiddly.** A tip slides across the screen at its depth;
   to push it in depth you orbit first.

The root cause is the order of decisions. The medium (particles), the style
(observatory HUD, 3D) and the rules (the law, the grammar) came first, and
each lesson's standard diagram was then fitted into them. The ten decisions
logged on 5 December each build on the first one; none revisits it.

## The bar

A visual is ours, and intuitive, when it passes three tests:

1. **No legend.** Someone who hasn't read the text can say what changed from a
   five-second clip, because the cue borrows something they already know from
   the physical world.
2. **Not available elsewhere.** For each lesson, name the best-known existing
   explainer and say what the reader can see here that they can't see there.
3. **Same cue, same meaning, next lesson,** because the cue is physics, not a
   convention.

## Proposal: instruments of light

The site is an observatory. An observatory doesn't look at dots; it works with
light: lenses, mirrors, shadows, filters, beams and photographic plates. Make
that the medium. Each lesson is an instrument on a bench that bends, splits,
focuses or blocks light, and the reader sees the result where the light lands.

This is not a stretched metaphor. Light really computes these things: lenses
act on rays as matrices (ray-transfer matrices), a lens pair with a mask
convolves an image (the optical correlator), photonic chips multiply matrices
with light (Shen et al., 2017), and whole networks have been built from
diffractive layers (Lin et al., 2018). And light obeys the law for free:
passive optics can't create or destroy it, only move it, so brightness is a
measure everyone already reads.

### Rule 1: light, not dots

Particles become photons and are seen where they land: on a screen, a wall, a
plate. Additive light turns density into brightness with no trick: where
photons crowd, it glows. 3D is for the apparatus (beams, lenses, screens),
which reads well in 3D because it is solid; the data's image lands on
surfaces, which read well because they are flat.

### Rule 2: every cue is something light already does

| Meaning | Today | With light |
| --- | --- | --- |
| Measure (volume, probability, weight) | Particle density | Brightness: focused light blazes, spread light dims (a magnifying glass, a torch) |
| Identity (class, token, source) | Hue | Colour of light, in complementary pairs |
| Identities merged, information lost | Sparks | Colours mix: cyan and red light on one spot make white, and white can't be unmixed |
| A dimension lost (det = 0) | Merged points, a null-space beam | A shadow: every point along a ray casts the same shadow, and the ray's direction is the null space |
| Orientation flipped (det < 0) | Inner skin turned outward | A mirror image: a right hand comes out as a left hand |
| Uncertainty | Jitter | Blur: the image is out of focus |
| Change over time | Trails | Long exposure, like star trails |
| Error | Flicker | Light in the wrong place: a colour where it doesn't belong |
| A threshold | Ripple | The edge between light and shadow |

None of these needs a key.

### Rule 3: pull the result

The reader's verb is to put the light where they want it, and the instrument
gives way. They grab an outcome (a star's image, the brightness of an answer,
the edge of a shadow) and pull; the parameters follow by the real maths: an
exact solve for linear maps, a gradient step for everything else. Which parts
move, and how stiffly, is the lesson:

- Linearity is felt as rigidity: pin three points of a 3×3 map and space
  locks.
- A derivative is felt as gearing: how far the input must move for the output
  to move a little.
- Backprop is the reader's own pull spreading back through the instrument.
- Conservation is felt as what has to give elsewhere: pull one answer brighter
  and the others dim.

This also removes most HUD controls. Presets, the morph slider and view
buttons give way to acting in the world.

### Photons as possible worlds

Where a lesson is about uncertainty (sampling, bias and variance, SGD,
diffusion, temperature), each photon is one possible world: one sample, one
training run, one continuation. Then blur isn't a shader effect: it is the
worlds disagreeing, and the image comes into focus when they agree.

### Noise to meaning is focusing

At rest the nebula is out of focus: soft, overlapping discs of light (each
disc keeps its photon's light, so the law holds). Entering a lesson brings an
instrument into focus. Coming into focus is how a telescope turns noise into
meaning, and it is what a diffusion model does.

## The pilot, rewritten

Matrices as transformations, the same six observations:

1. **Three arrows hold space.** A constellation shaped like a hand, in two
   classes of star (cyan and red), passes through the lens A and lands on a
   screen. Drag any star's image and space follows. Pin it and drag another:
   after three, space locks. A matrix is where three points go.
2. **A neuron reads one number.** The neuron is a screen that sees only a
   shadow: the data's shadow on one line. Where the cyan and red shadows
   overlap they mix to white, and white is where the neuron is confused. Turn
   space until the shadows part into two clean bands. That is what a linear
   readout is, and it needs no legend.
3. **Volume is the determinant.** Light through a stretching lens spreads and
   dims; through a squeezing lens it focuses and blazes. Brightness is 1/|det|
   on its own. Push det below zero and the right hand comes out as a left hand.
4. **Flat loses information.** At det = 0 the lens focuses space onto a plane:
   a blazing sheet. Points along the crushed direction land together, like a
   shadow, and where the two colours land together they mix to white. No lens
   can unmix white light: there is no inverse.
5. **Order matters.** Two lenses on the bench. Slide one past the other and the
   image on the screen changes.
6. **Where flat walls end.** A ball inside a shell. On the neuron's screen the
   ball's shadow always sits in the middle of the shell's, whichever way space
   turns: cyan always lands inside red, and the middle is always white. The
   reader sees *why* no linear readout can work, instead of watching a score
   stall near 50%.

Observations 2 and 6 are the strongest: "a neuron sees a shadow" is the actual
definition of a linear readout, and it shows the limit of linear models in one
frame.

## How far it reaches

Correspondences that are true, not decoration:

| Lesson | Instrument |
| --- | --- |
| Vectors and dot product | A surface catches light by the cosine of its tilt (Lambert's law): its brightness is a dot product |
| Norms and projections | Projection is a shadow; the nearest point is the foot of a perpendicular ray |
| Eigenvectors | A laser cavity: light bouncing between mirrors settles into the mode with the largest gain. That is power iteration (the Fox–Li method finds laser modes this way) |
| SVD and low rank | An image as a sum of projector layers; low rank means fewer projectors |
| Jacobians | Up close a warp is a lens; brightness scales inversely with det J, and caustics (the bright lines at the bottom of a pool) are exactly where det J = 0 |
| Taylor and curvature | Curvature is a focal length; a step that is too big overshoots the focus |
| Chain rule, backprop | A train of filters: transmissions multiply as local slopes do, and the gradient is light sent back through the train |
| RNNs, residuals, normalisation | Light round a loop dims or grows each pass (vanishing, exploding); a residual is a bypass fibre round the dark filters; normalisation is auto-exposure |
| Convolutions | A stencil swept over the image: light passes where the pattern matches |
| Distributions, sums of variables | Photons on a plate: a histogram is an exposure; adding random variables blurs one image by the other (convolution), and repeated blurring tends to a Gaussian |
| Bayes | Light through a filter (the likelihood), then auto-exposure (dividing by the evidence) |
| Regression | The least-squares fit is the shadow of the target on the plane of what the model can make |
| Decision trees, forests | Beam splitters routing light into buckets; a forest averages many splitter networks |
| Diffusion | Forward noising is defocus; the score points the way to refocus; sampling brings the plate into focus |
| Attention, softmax | Spotlights with a fixed total power: pull one brighter and the rest dim; temperature is how tight the beams are |
| Sampling and decoding | Top-p is an iris that opens until it admits a fraction p of the light |

Where light would be forced, and the plain verb (pull the result) carries the
lesson instead: GANs, RLHF, scaling laws, genetic algorithms, particle swarms,
and the loss-landscape lessons (descent is better felt by pulling than shown
as light).

## Risks

- **Metaphor creep.** Use a light behaviour only when it is the true maths or
  a faithful analogue, say which in the codex, and otherwise use plain
  geometry.
- **Rendering cost.** Screens and plates need an accumulation buffer and
  additive splatting. Cheap at half resolution on phones, but new engine work.
- **Projectors.** Dark scenes wash out on projectors; test the look there
  early.
- **Sunk work.** The pool, the allocator, the Hilbert pairing and the track
  clouds still apply (photons are borrowed from the nebula). The 3D-scatter
  forms and the cue effects (sparks, beam, skins, ripples) mostly don't.

## What it means for the plan

- **Pause** work tied to the particle look: home and atlas as maps of clouds,
  converting more lessons, and locking the grammar.
- **Prototype before building.** Three standalone sketches, not engine work,
  from different tracks so the language isn't fitted to linear algebra:
  1. matrices, observations 2, 3 and 6, head to head with the current pilot
     and with 3Blue1Brown;
  2. backprop as a train of filters, with the reader pulling on the output;
  3. sampling and temperature as photons on a plate, with an iris for top-p.
  The sketches and their specs are in
  [../sketches/light/](../sketches/light/README.md); preview them with
  `node sketches/serve.mjs`.
- **Judge each sketch against the bar** (no legend, not available elsewhere,
  same cue next lesson) on a laptop, a phone and a projector.
- **Then** rewrite world-vision.md, the grammar and the decision log, and
  retrofit the engine.

## What the first sketches showed

Built 5 December 2026 (`sketches/light/`), checked on a desktop and a phone
layout in the browser pane; not yet judged on a real phone or a projector.

- **Strongest, and new:** the neuron's shadow. Turning space until the two
  shadow bands part, and the ball whose shadow always lands inside the shell's,
  read with no caption. So does the vanishing gradient as a pull of light that
  dies halfway back down the train while the forward light still arrives, and
  temperature as light gathering into one word until it blazes.
- **White must mean mixing only.** Additive light also turns one dense colour
  white, which blurs "both identities here" with "a lot of one". Screens that
  carry meaning need per-colour exposure: each colour saturates at its own
  pure hue, and white appears only where both arrive. The engine needs this.
- **Plain gains can't show a vanishing gradient.** With equal plain lenses
  every lens gets the same update, because the forward light shrinks as fast
  as the pull. The honest picture needs saturating lenses: the light survives
  while the slopes shrink. The light language caught a wrong claim before it
  reached a lesson.
- **Brightness steps between neighbouring regions are subtle.** A lens that
  changes intensity by 1.4× reads, but only just. Where a step matters, the
  scene should put the two brightnesses side by side, as the backprop
  photometer does, rather than ask the eye to compare along a beam.
- **The law costs little.** Shedding light into the haze and summoning it back
  is visible and reads as physics, not bookkeeping.
