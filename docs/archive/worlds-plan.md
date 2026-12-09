# Eight worlds: the plan for every track

6 December 2026. The user saw [Refocus](../sketches/divine/refocus.html) on a
second device and said they loved it, and asked for this: a plan to use that
art style across all the tracks, **not by restyling the current visuals, but by
thinking out of the box**. The research and the bar behind it are in
[art-direction.md](art-direction.md). This plan replaces the *manner* of
[light-plan.md](light-plan.md) (an instrument on a bench) but keeps its
*content* (what each lesson teaches).

## 1. The leap

Refocus is not a diagram drawn in a new style. It is **a cloud of light carried
by a map, with the reader's hand on a character**. That sentence is the
transferable thing, and almost every lesson in the curriculum fits it:

| In Refocus | In general |
| --- | --- |
| 65,536 motes, out of focus | An ensemble: data, samples, hypotheses, embers, worlds |
| Exact ODE trajectories | The lesson's own map: a matrix, a gradient flow, a layer, a sampler |
| The spark | The reader's one handle: a parameter, a time, a count, a temperature |
| Dusk to dawn | Ambiguity to identity: the colour script |
| Threads | The path any one grain took |
| The window | The meaning the cloud arrives at |

Three structural moves follow, and they are what make this more than a new
paint job.

1. **A world per track, a chapter per lesson.** Eight places, each with its own
   light and medium. A lesson is a *chapter in its track's world*: the same
   place, a different moment, the camera in a different spot. The reader walks
   through a world, not through 46 separate demos. This also gives the
   persistent world a geography.
2. **Real things, not toys.** Where the maths allows, the scene runs on the
   real object: the exact ODE (done), a real trained network, a real tokenizer
   merge table, real attention weights from a real small language model, the
   real training run of a GAN. The wonder of a real model's mind beats any
   illustration of one.
3. **Every page begins at dusk.** The shared resting state is static (the
   defocused nebula). Entering a lesson takes the pool from dusk toward the
   track's dawn colour; leaving returns it. The home page is Refocus itself.

### The five rules every scene keeps

From the bar in [art-direction.md](art-direction.md), made operational:

1. A spark the reader holds, with weight (spring, lag, stretch, hop to invite).
2. One authored moment per chapter: anticipation, the event, a long hold.
3. Vastness: at least 50,000 motes on the GPU on a laptop (about 36,000 on a
   phone); out of focus is a disc of the same light. In scenes whose subject is
   authored geometry (mode D: trees, text, gears), the pool is still there as
   the medium the geometry is lit by and dissolves into.
4. The sky is the progress bar: shared indigo dusk to the track's own arrival
   colour. Colour appears with identity, never before.
5. The maths is exact, and each chapter says which tag it earns:
   **exact** (the maths itself), **analogue** (the same structure in another
   medium), or **plain** (geometry only). Costumes with no maths inside them
   get dropped.

## 2. The kit, extracted from Refocus

Refocus is one file. The plan starts by turning it into a small shared kit of
ES modules, without changing how it looks. The kit lives in
`sketches/divine/kit/` first, not in `src/`: see section 2.1.

| Part | What it is | From Refocus |
| --- | --- | --- |
| `glow` | HDR target, dual-filter bloom, halation, shafts from the true image, chromatic fringe, grain, vignette, tone map | The post chain |
| `motes` | A fixed pool with four **modes** (below) | Vertex shader, bokeh-to-point focus, iris |
| `spark` | The handle: spring, hop, stretch, drag, keyboard parity | The spark and its physics |
| `threads` | Paths of selected motes drawn from the atlas | The thread pass |
| `script` | Colour script: sky and exposure as functions of progress and the track's arrival colour | The sky shader |
| `captions` | One line at a time, long holds, `aria-live` | The caption logic |
| `lens` | Pointer parallax and per-mote depth | The multiplane parallax |
| `data` | Build-time pipelines that produce real data (trained nets, embeddings, attention, tokenizer merges, training runs) | New |

### The four mote modes

Every scene picks one, which is what keeps the cost of 46 scenes sane.

| Mode | How positions are made | Used by |
| --- | --- | --- |
| **A. Atlas** | Solved once on the GPU (or offline) into a texture of moments, then scrubbed by the spark | Diffusion, annealing, bias and variance, GAN and training runs |
| **B. Closed form** | A formula in the vertex shader: `x = f(x0, p)` | Matrices, eigenvectors, Jacobians, noising, Bayes |
| **C. Live simulation** | A GPU ping-pong state updated each frame | Embers, swarms, populations, the infinity room's gain |
| **D. Authored geometry** | Small counts placed by code: trees, text, gears, tiles | Trees, tokens, mirrors, gears |

Budgets: the kit under 40 KiB gzip on top of the engine; data files lazy
loaded and licensed; one scene's textures under about 30 MB (Refocus's atlas
is about 25 MB at 65k motes). Phones use fewer motes (Refocus uses 36,864 on a coarse pointer) and lower
resolution. If WebGL 2 with float targets is missing, the page shows a still
frame of the scene, its captions, and the codex.

### 2.1 Where the kit lives, and when it joins the site

The site's persistent field (`src/features/field/engine.ts`) is three.js: a
CPU particle system of 9,000 to 20,000 motes with springs, an allocator and
its own HDR pass. Refocus is raw WebGL 2: 65,536 motes positioned on the GPU,
float render targets, an atlas texture array. These do not merge by copying
files, and the merge should not be guessed before the worlds exist.

1. **Now: a standalone kit.** `sketches/divine/kit/*.js`, plain ES modules
   with no build step, raw WebGL 2. Refocus is rebuilt on it at visual parity,
   then every chapter is a sketch page `sketches/divine/<track>/<slug>.html`
   that imports the kit. Nothing in `src/` changes in this phase.
2. **After the Diffusion world is judged: the integration decision.** Either
   the kit becomes the site's renderer (the field engine's springs and
   allocator move to the GPU, as mode C), or a lesson page runs the kit in its
   own canvas while the field holds the dusk behind it and hands over at the
   edges. The deciding numbers are measured then: frame time on a mid-range
   phone, bundle size, and whether the law (one shared pool) survives.
3. Porting the sketch pages into lesson scenes follows that decision, track by
   track, under the existing slugs.

### 2.2 How work is handed to other agents

On 6 December 2026 the user asked for the plan to be written so that cheaper
agents can pick up the work and build it separately, with only a final
review. The handover is therefore a set of self-contained **packages**, each
with a full spec, described in [worlds-work.md](worlds-work.md):

- **The packages and their order** are a dependency table, not phases: the
  kit (K0) first, then every chapter in parallel, the data packages
  alongside, and one final review (R) at the end.
- **Each spec** (`sketches/divine/specs/`) fixes the maths with every
  constant, the scene, the spark's exact mapping, the beats, the captions
  word for word, the codex text, the acceptance frames and what is out of
  scope. The lead wrote them all; agents do not design.
- **Each agent** writes only its own files, makes no commits, installs and
  downloads nothing unless its spec says so, checks its own frames with the
  headless harness (`sketches/divine/tools/shot.mjs`, which drives the
  installed Chrome on the real GPU), and writes a short report.
- **The final review** is the only review: every page by hand and by
  harness, judged against the bar, the maths against its spec, and sameness
  across worlds; fix lists go back to new agents with the same package ID.

The trade is deliberate: less steering between worlds, so the specs carry the
art direction that a lead's mid-course reviews would otherwise carry.

### 2.3 Data pipelines

The language-model and deep-learning chapters need real data (trained small
networks, embeddings, attention weights, a logit lens, training checkpoints).
This machine has Node 26 and Python without numpy or torch.

- **Small networks** (XOR, spirals, the autoencoder pair, the 2D GAN, a tiny
  character model) are trained by our own scripts in plain Node: they are
  small enough, the code is ours, and the runs are reproducible from a seed.
- **Embeddings**: the GloVe vectors are released under the Open Data Commons
  Public Domain Dedication and Licence; ship a few thousand words reduced to
  what the scene needs. Check the licence text before shipping.
- **Attention weights and the logit lens** come from a real pretrained
  model, GPT-2 small (12 layers, MIT licence per its model card), run in a
  Python environment with CPU torch and transformers. Set up on 6 December
  2026 with the user's agreement: `sketches/divine/data/.venv`, pinned in
  `sketches/divine/data/requirements.txt`; the weights are in the Hugging
  Face cache. Checked: it returns all attentions and hidden states, and in
  T3's sentence layer 5, head 10 attends from "it" to "lighthouse" (0.78).
- **GloVe** was downloaded the same day (862 MB, from Stanford's
  `downloads.cs.stanford.edu`) into a git-ignored cache beside the data
  scripts.

## 3. The worlds

Palette rule: every chapter starts in the shared indigo dusk and arrives in its
track's accent (the existing OKLCH tokens in `site.css`). Where physics owns
the colour (the forge's blackbody glow), it overrides, and the chapter says so.

| Track | World | Medium | Arrives in |
| --- | --- | --- | --- |
| Diffusion | The Hour Before Dawn | Fog, bokeh, stained glass | Rose-gold, magenta |
| Linear algebra | The Glass Sky | The whole starfield, turned by hand | Cyan |
| Calculus | The Observatory | Clockwork and a mountain of wind | Lime |
| Optimisation and search | The Fireflies' Mountain | Fog of war, murmuration, a forge | Green |
| Probability | The Long Exposure | Night coast, light rain, candles | Amber |
| Classical machine learning | The Gallery | Mondrian, stained-glass territories, a braid of worlds | Coral |
| Deep learning | The Dive | A descent through layers; rivers; infinity rooms | Violet |
| Large language models | The Library of Light | Dust becoming script; a nave; a garden of forking paths | Periwinkle |

For every world below: the premise, the flagship (the world's defining piece,
with the most detailed spec), and a table of
chapters. Each chapter row gives the **scene** (the new idea), the **exact
maths**, the **moment and the spark's pull**, the **mode and any data**, and
the **tag**.

---

### 3.1 Diffusion: The Hour Before Dawn

**Premise.** The world is Refocus. Noise is dusk, where nothing can be
identified (*kataware-doki*). Meaning is dawn. All five chapters happen in the
same place, as five moments of one night.

**Flagship.** `reverse-sampling` is Refocus itself, plus the step count.

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `forward-noising` | **Dusk.** The window drowns in its own sky. The sky is the noise schedule; two schedules are two kinds of sunset | `x_t = a_t x0 + s_t e` with a fixed `e` per mote | Pull the spark down: the colours bleed to indigo, then one round glow. Anticipation: the first grain moves long before you notice. Threads: each mote's path as a star trail | B, no data | exact |
| `score-and-denoising` | **Where did you come from?** Drag one grain in the static; the part of the window it could have come from lights up, with its centre as a small spark | Posterior weights `w_k(x)` of the mixture under `N(a mu_k, v)` with `v = a^2 s0^2 + s^2` (every component shares the width `s0`, so `v` is shared); `score = (a m - x) / v` with `m = sum w_k mu_k`; Tweedie's mean `(x + s^2 score) / a` | Drag across the static: the lit patch swims over the panes, splitting in two when the grain sits between petals. Hold: the caption says "the best guess is the middle of what might have been" | B + one CPU pick | exact |
| `reverse-sampling` | **Refocus**, with a second spark for the step count. Too few steps: grains land between the panes in muddy light | Probability-flow ODE (built); Euler with n steps; DDPM with fixed noise | The step count is pulled down until the window smears; "the average of possibilities" | A (built) + extra atlases | exact |
| `guidance` | **Two windows.** The rose and a second picture share the sky. Condition on one, then push | Classifier-free guidance on mixtures: `s_c + w (s_c - s_u)` | Pull `w` up: grains pour toward the chosen window's centres and the picture becomes a knot of blazing points; diversity visibly lost. Re-solves on release (Refocus's full solve took a second or two in the preview pane; not yet timed on a device) | A, re-solve | exact |
| `training-objective` (planned) | **Many ways back.** At one place in the static, thousands of real data points each send the ray that would have led here | Regression target `e` against its mean; the loss floor is the spread | Pull the network's arrow away from the average and the spread of rays shows why the loss cannot reach zero. Hold on the average | B | exact |

---

### 3.2 Linear algebra: The Glass Sky

**Premise.** The nebula behind the site becomes the object: a hundred thousand
stars you turn with your hand. A matrix is **where the whole sky goes**.
Crystal, prisms and caustics supply the light.

**Flagship.** `matrices-as-transformations` ("Turn the sky").

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `vectors-and-dot-product` | **The solar field at dawn.** Twenty thousand solar panels in a desert, each with its own normal. The spark is the sun. Each panel glows with the power it catches, dark on its back. (Panels, not mirrors: a mirror's glint is reflection, not the cosine law) | `I = max(0, n . l)`, Lambert's cosine law, which is the panel's real power | Raise the sun: a wave of light sweeps the field and the brightest panels are the closest matches. Anticipation: a dark field, one tile flares first. This scene returns for embeddings and attention | B | exact |
| `norms-and-projections` | **A flood in a city.** Water spreads from a source through a street grid. Three media: open water (circle), streets (diamond), king's moves (square). Noon shadows give projection | Arrival time is the norm; the shadow foot is the orthogonal projection; L1 touches a line at an axis first | Pull the source: the diamond's first touch snaps to the axis ("sparse"), the circle's glides. Hold on the shadow at a right angle | B/C | exact; king's moves analogue |
| `matrices-as-transformations` | **Turn the sky.** 100,000 stars with a constellation shaped like a hand. Pin a star and drag; after three pins the sky locks. Squeezing the sky makes it blaze; flattening it collapses it into one bright line, where the two classes mix to white | `A` from pinned points by least squares; density `1/\|det A\|`; the readout neuron's shadow | The moment: pull one star and the **whole night turns with it**. The reader's hand on the cosmos. Then the shadow parts into two bands, and the ball in a shell cannot be parted | B (the solver on the CPU, the map in the shader) | exact |
| `eigenvectors` | **The sky has a spine.** Apply `A` again and again to the whole sky as a long exposure. Stars streak and spiral, then gather onto one glowing line: the dominant direction. The invariant lines shine through the swirl; complex eigenvalues make a vortex | `A^k x0 / \|lambda_1\|^k`, one scale for the whole sky (scaling each star by its own norm would squash the sky onto a circle); power iteration | Pull the spark to raise the second eigenvalue toward the first: the collapse slows, and at equal sizes it never comes (a plane of spines). Hold on the last frame: one line | B | exact |
| `svd-low-rank` | **The window from layers.** The Refocus rose window as an image, rebuilt from crossed stripes of light. Each stripe pair is one singular triple | SVD of the rasterised image; rank-`k` reconstruction (negative parts clipped, said in the codex) | Raise `k`: the window appears out of plaid, and a row of lamps (the singular values) falls away. The moment is the frame where it becomes recognisable | B/D | exact |

---

### 3.3 Calculus: The Observatory

**Premise.** Clockwork and wind. Derivatives live in the things that move:
a spark that stretches as it speeds up, gear trains, embers on a slope. The
Disney principle of squash and stretch *is* the derivative.

**Flagship.** `gradient-descent-optimisers` ("A hundred thousand embers").

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `derivatives` | **The stretch.** The spark rides a curve at constant horizontal speed. Its lean is the slope; a trail records the curve; a second spark below rises and falls with the first one's vertical speed, and its trail draws `f'` | `f'(x)` is the vertical speed at unit horizontal speed | At a turning point the vertical speed is zero: the lean goes flat and the second spark crosses the axis; at a kink it snaps from one lean to the other. Pull the spark along | D/B | exact (stretch is a design mapping) |
| `gradients` | **Embers on the mountain.** A terrain of light with contours as glowing shorelines. Embers fall along `-grad f`; a low lamp shades the slope, painted as `grad f . u` itself (a design choice: real lighting is only close to this) | `-grad f`; `d_u f = grad f . u` | Release a handful of embers from the spark and watch each cross the shorelines at right angles. Hold on the shoreline | C | exact |
| `chain-rule-computational-graphs` | **The orrery.** Nested rings turned by non-circular gears. Turn the outer ring; each inner ring turns by the product of the local ratios. Pull the output ring and the back-pull climbs the train. A dead gear slips (a ReLU with no output) | Ratios are local derivatives and multiply; a flat cam has zero derivative | The moment: the whole train answers one touch with the exact product; a photometer reads each ratio. The back-pull is the gradient | D/B | exact |
| `jacobians` | **The pool floor.** Dawn sunlight through a rippled surface falls on the floor. Where the map folds, light piles into caustic lines. Drop the spark as a stone and the ripples move | Forward map `x = u - D grad h(u)` (`D` is depth times `1 - 1/n`); density `1/\|det J\|`; caustics where `det J = 0` | The moment: the net of bright lines blooms and wobbles under your stone. The codex notes the same map read backwards is a gravitational lens | B | exact (paraxial) |
| `taylor-and-curvature` | **Where the model lies.** A translucent bowl (the local model) hugs the true surface. Light is bright where the model agrees with the truth and dark where it lies | `f(x+d) ~ f + g.d + d'Hd/2`; error in the dark | Pull the spark to take Newton's step into the bowl; too big a step lands in the dark. Hold on the edge of the lit region | B/D | exact |
| `gradient-descent-optimisers` | **A hundred thousand embers** in a ravine, then a Rosenbrock valley. Momentum leaves smoke trails; Adam shapes each ember's step per axis; mini-batches are gusts of wind | Gradient flow, heavy ball, Adam, SGD with noise | The moment: the whole cloud streams down and the plain-descent embers zig-zag across the valley while the momentum embers glide. Pull the learning rate until the cloud blows up | C | exact |

---

### 3.4 Optimisation and search: The Fireflies' Mountain

**Premise.** A mountain range in the dark. Nothing is visible until it has been
probed, and the probes are a fixed budget (the law, finally earning its keep).
Search is lighting the dark.

**Flagship.** `simulated-annealing` ("The forge").

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `landscapes-and-local-search` | **Fog of war.** Throw lanterns; each lights one spot's height. You and three algorithms share the same 60 lanterns | Random search, hill climbing, restarts, as written | The reader plays first and tries to beat them; then the three replay with trails. The moment is the last lantern | D + a terrain field | exact |
| `genetic-algorithm` | **Plankton.** A bioluminescent sea. Each founder has its own hue; children mix their parents'. Brightness is fitness, and the light of the unfit is recycled into children | Selection, crossover, mutation, diversity | The moment: one hue sweeps the sea and the others vanish, premature convergence made visible. Pull the mutation rate to bring colour back | C | exact |
| `particle-swarm` | **Murmuration.** Thirty thousand fireflies. Each leaves an ember where it was best, and all are drawn toward the swarm's beacon | Velocity update with inertia, personal and social pulls | The moment: the swarm banks and turns as one. Pull the social weight up and it collapses early | C | exact |
| `simulated-annealing` | **The forge.** A glowing blade cooling. The glow of visits is hot white and spread everywhere, then settles into the deepest valley as it cools; quench it and it freezes in the wrong one | Boltzmann `p ~ exp(-E/T)`; Metropolis acceptance; cooling schedules | Pull the spark to cool. Anticipation: the white deepens to orange, then a held breath before the valleys separate. Colour follows blackbody, overriding the track green (physics owns it) | A (equilibrium by temperature) + C (the quench); offline MCMC | exact; blackbody colour analogue |

---

### 3.5 Probability: The Long Exposure

**Premise.** Photography at night. Samples are photons; a histogram is an
exposure that develops; probability is a share of the light. Long exposure is
the medium, and every chapter leaves traces.

**Flagship.** `maximum-likelihood` ("The lighthouse").

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `distributions-and-sampling` | **Light rain.** Drops of light enter from the left wall at uniform heights `u` in (0, 1), fly level until they meet the cumulative curve, then fall straight to the floor. The floor develops into the density | Inverse transform sampling `x = F^-1(u)` | Paint the density with the spark; the curve re-integrates and the rain re-routes. The moment: the floor's exposure converging, speckle to shape | B (the CDF in a texture) | exact |
| `bayes-rule` | **The lantern census.** A thousand lanterns, then a coloured filter. Each lantern's brightness is its weight; evidence multiplies them; auto-exposure renormalises. A second scene sweeps coin biases across the sky and each flip re-lights them | `p(h given e) = p(e given h) p(h) / Z` as brightness weights | The moment: after a positive test the sky is still mostly the common colour. Flip coins with the spark and the cloud narrows. Learning is focusing | B | exact |
| `lln-and-clt` | **The candle cathedral.** One flickering candle, then ten thousand. The hall's glow steadies; a long-exposure strip plots its fluctuation, and the values the strip passes through pile up at its side into a bell | Sum of `n` independent flickers; `1/sqrt(n)` shrink; the bell | The moment: raise the count with the spark and the flutter calms, until a hall of a hundred thousand candles glows steadily. Awe from vastness, and the proof | C/D + CPU sums | exact |
| `entropy-cross-entropy-kl` | **Surprise has depth.** A tree of lanterns. A drop falls through splitters; its depth is its surprise in bits. A tree built for the wrong distribution makes the drops fall deeper on average | Code length `-log2 q`; entropy; cross-entropy; KL as extra depth. Depths are whole numbers, so the scene uses probabilities that are powers of one half, where they are exact (otherwise the best tree is within one bit of the entropy, and the codex says so) | Pull the tree's branching toward the truth and the average depth sinks to the entropy and stops | D | exact |
| `maximum-likelihood` | **The lighthouse.** A lighthouse at an unknown spot sweeps its beam at random angles; flashes land on the coast. Slide your guess for the lighthouse and watch the likelihood glow. The scatter has heavy tails, so the mean fails while the likelihood does not | Landing `x = a + b tan(theta)` is Cauchy; the likelihood in `(a, b)` | The moment: a flash lands far away and drags the mean; the likelihood barely moves. Drag the guess; a plate of all guesses glows brightest at the maximum | B/D | exact |

---

### 3.6 Classical machine learning: The Gallery

**Premise.** A gallery of rooms, each a different way of dividing a plane.
Mondrian, stained glass, a braid of parallel worlds. Classification is
partition, and partition is composition.

**Flagship.** `random-forests` ("A thousand Mondrians become a sunset").

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `regression` | **The springs.** A rod of light laid across scattered stars, each joined to it by a spring on a sliding collar, so every spring stays vertical. Let go and the rod settles | Vertical springs have energy `k e^2 / 2`, so equilibrium is least squares; logistic: a soft edge | Pull the rod away and let go: it springs back to the best fit. Drag an outlier: its spring pulls hard because the energy is a square. Switch to a robust spring that slackens | C | exact (vertical springs) |
| `bias-variance-overfitting` | **The multiverse braid.** A thousand resampled worlds, each a fitted curve, drawn as one luminous braid. Bias is where the braid's centre sits; variance is its width | Fits for polynomial degree `d` on 1,000 resamples | Pull the spark to raise model flexibility: the braid goes from tight and wrong to wide and right. The moment: it splits into fibres | A (computed in the browser) | exact |
| `k-nearest-neighbours` | **Stained-glass territories.** Each training point is a lead, each class a colour; the nearest lead owns the pane. Larger `k` frosts the glass; where the vote splits, the colours mix to white | Voronoi cells; the `k`-nearest majority | Drag a lead and its territory reflows. Raise `k` and the boundary softens, then the whole window washes to the majority colour | B/C | exact |
| `support-vector-machines` | **The widest road.** A road laid between two villages; the two houses that touch its edges are lit, and only they matter. Lift the plane into a hill and the flat road becomes a circle seen from above | Margin maximisation; support vectors; the lift `(x, y, x^2 + y^2)` | Widen the road with the spark until houses stop it; move an unlit house and nothing changes, move a lit one and the road swings | D/B | exact |
| `decision-trees` (planned) | **Mondrian.** Each split is a line of light across the canvas; each leaf is a rectangle filled with its majority colour. A tree paints a Mondrian | Axis-aligned splits by impurity gain | Pull the depth: lines appear one at a time, each at the best place. Too deep and a tiny rectangle surrounds every point | D | exact |
| `random-forests` (planned) | **A thousand Mondrians.** Many trees on resampled data with random features, laid over one another. The overlay averages into a soft watercolour, white where the trees disagree | Bootstrap, random features, vote (mean of leaf probabilities) | The moment: add trees with the spark and the hard paintings blur into a sunset whose edges are the real uncertainty | A/D | exact |

---

### 3.7 Deep learning: The Dive

**Premise.** Depth is a descent. Each layer is a deeper water column in which
the data is re-described, and a trained network untangles what was knotted
above. The camera dives with the reader.

**Flagship.** `backpropagation` ("Blame goes upstream", then the dive).

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `universal-approximation` | **The ribbon.** A ribbon of light lies across a skyline (the target). Each hinge is a fold in the ribbon, glowing where it bends. Pull the ribbon toward the skyline and hinges appear where it must bend | Sum of ReLU hinges; gradient descent on position and height | The moment: the ribbon locks onto the skyline when there are enough folds. Pull the fold count with the spark | D | exact |
| `backpropagation` | **Blame goes upstream.** A river delta is the network. Light flows down it; the loss is where it reaches the sea. Then a tide rises up the same channels, thick where the blame is large. Each channel's width changes by (what flowed in) times (the tide). After XOR is learned, **the dive**: a second small net, trained on two interleaved spirals, carries the whole plane through its layers and the knotted classes untangle | Exact gradients of a small net; the trained layers' activations (trained in Node) | The moment: the tide's reach shows how far a pull travels; a vanishing channel is a dying tide. The dive is the reveal: two spirals pass through three layers and part | A (training run offline) + B (layers) | exact |
| `convolutions` | **The searchlight.** A searchlight sweeps a lit city seen from above. Its beam shape is the kernel; the brightness it finds is painted behind it. The same lamp everywhere. Stacked searchlights widen the area each sees | Correlation; receptive-field growth | Pull one pixel of the feature map brighter and the beam reshapes toward what lit it. Moment: the vertical-bar kernel lights every facade | B/D | exact |
| `rnn-lstm` | **The infinity room.** Two mirrors face each other; every bounce multiplies the light by `r`. Below one the corridor fades into the dark, above one it blows out; a protected lantern on a tracked rail keeps its brightness (the cell state) | `r^t`; the gate keeps a constant path | The moment: the corridor of reflections (a nod to Kusama's rooms) recedes into black at `r = 0.9`; the pull from the far end dims with it. Pull `r` through one | C/D | analogue (the structure is the same, the physics is not the model) |
| `residuals-and-normalisation` | **The beacon chain.** Fifty hilltop beacons relay a signal, each passing on 0.9 of it. A bypass line carries the original. Each station recalibrates its brightness (normalisation) | `x_{l+1} = x_l + f(x_l)`; products of 50 factors | The moment: without the bypass the last beacon is a speck; with it, the signal and the pull both arrive. Pull the gain through one and watch it blow out | D | analogue |
| `autoencoders-vae` | **The hourglass.** A cloud of shapes (each made by two hidden factors) squeezes through a two-number waist and is rebuilt. The waist is a plate; walk the spark across it and the rebuilt shape morphs. An ordinary autoencoder's plate typically has dark gaps; the variational one is typically a continuous glow (the pair shipped is checked to show this, and the codex says it is typical, not guaranteed) | Encoder and decoder trained offline in Node; the KL term | The moment: walk into a gap and the rebuilt shape turns to mush; on the other plate the walk never fails. Compare the two plates | A/B (trained offline) | exact |
| `gans` (planned) | **The duel.** Two sparks, a forger and a detective, each with its own spring. Real motes and forged motes on one plate, with the detective's edge between them. The pair chase one another | A real, small GAN run recorded offline in Node, 2D, with fixed seeds | The moment: the forger's cloud piles into one blazing knot (mode collapse) or the plate turns white (equilibrium). Pull time | A (recorded run) | exact |

---

### 3.8 Large language models: The Library of Light

**Premise.** Language is light that learns to be written. The world is a
library: dust becoming script, a galaxy of meanings, a nave in which a
sentence is carried toward its next word. These chapters run on **real
models**, so the first scene is itself a reveal.

**Flagship.** `transformer-block` ("The nave and the procession").

| Lesson | Scene | Exact maths | Moment and the pull | Mode and data | Tag |
| --- | --- | --- | --- | --- | --- |
| `tokenisation-bpe` | **Dust condenses into words.** A line of text is fine dust, one grain per character. The most frequent neighbouring pair is drawn together and fused into a brighter bead, everywhere at once | Byte-pair merges on a real corpus; the merge list | The moment: the vocabulary grows and the line shortens, then a rare word shatters into many small grains. Pull the merge count | D; build-time merges | exact |
| `embeddings` | **A galaxy of meaning.** Words are stars; neighbours are related. Relationships are constellation lines of light. The view is a 3D shadow of hundreds of dimensions; two stars that look close can be dark to each other | Cosine similarity; vector offsets (king - man + woman) | Fly the spark through the galaxy; light a word and its true neighbours glow, then an analogy's parallelogram draws itself. The caption owns up to the shadow | B; GloVe vectors (public-domain dedication), a few thousand words | exact |
| `self-attention` | **The gaze.** A sentence as a skyline. Every word is a lamp with a fixed budget of gaze, spread over earlier words by real attention weights from a real small model; the colour it receives is the mix of what it looks at | Softmax of scaled dot products; real head weights | Pull one beam brighter and the others dim (the budget is fixed). Moment: a pronoun's gaze reaching its noun across the sentence | D; precomputed real attention | exact (real weights, a few sentences) |
| `multi-head-positional` | **The clocks.** Position is the time on many clocks, each with its own speed. Two words compare the difference of their times, so only distance matters | Rotary encoding (RoPE): rotations at geometric frequencies, so a query-key score depends only on the offset. (Sinusoidal encodings added to the input only roughly have this property; the codex says so) | Slide a word along the sentence and its clock hands whirl; matches depend only on the offset. Moment: the fast hands and the slow hands together name one place | D/B | exact |
| `transformer-block` | **The nave and the procession.** A nave with one bay per layer of the model (twelve for GPT-2 small) is the residual stream. A token's light walks down it; in each bay it is read and written to, and the walls show what the model would say if it stopped there: the **logit lens**. The word changes its mind bay by bay | Residual updates; real layer-by-layer logit lens from a real small model | The moment: the procession reaches the end and the word is born, having shifted through wrong guesses on the way. Pull the spark to walk the bays. Real data, a few prompts | D; precomputed real logit lens | exact (real) |
| `next-token-training` | **Babble to Shakespeare.** A line of text written in light at successive checkpoints of a real tiny model: noise, babble, words, sentences. Noise to meaning at the level of language. A plain plot shows the loss on log axes | Per-position cross-entropy; scaling laws (plain) | Pull the spark through the training run and the text on screen comes into focus. The moment: the first real word | A (text per checkpoint); our own tiny character model trained in Node | exact |
| `sampling-and-decoding` | **The garden of forking paths.** A tree of continuations, branch brightness equal to probability. A lantern descends, choosing. Temperature is fog, top-p an iris, greedy the brightest path (and the loop it falls into) | Real next-token probabilities for a few prompts; temperature, top-k, top-p | The moment: the lantern's path leaves a long exposure of everything it didn't say. Pull the temperature through zero | D; precomputed continuations | exact |
| `rlhf` | **The kite.** A kite on a string over a field of candidate answers. Wind is the reward; the string is the tether to the reference model (the KL penalty). Pull the string tighter or looser and the kite's rest position moves | Optimum `pi* ~ pi_ref exp(r / beta)`; the string tension is `beta` | The moment: slacken the string and the kite flies to one absurd corner that the reward model likes (reward hacking). Pull `beta` back and it returns | D/B | exact (closed form) |

---

## 4. Home and the atlas

- **Home is Refocus.** The first thing anyone sees is a dusk and a spark. Lift
  it and the window forms; when it does, the shafts part to reveal the
  entrances ("Enter the atlas").
- **The atlas is the night sky with eight lights**, each a track's world as a
  distinct star-cloud in its arrival colour (the track clouds in the nebula
  already exist). Entering a track is a lens flight into that star.
- **Lessons are places in a world**, not tiles. The track page is the world
  seen from afar with its chapters as lit points; the reader can go in order or
  fly to any.
- **Every lesson begins at dusk and ends in the track's colour.** Leaving
  returns the pool to static: the pool is shared, so the law holds site-wide.

## 5. Order of work

The packages and their dependencies are in [worlds-work.md](worlds-work.md)
section 1. In short:

| Step | What | Depends on |
| --- | --- | --- |
| 1 | **K0**: extract the kit from Refocus at visual parity; **X1**: the Node training toolkit and small models | nothing |
| 2 | Every chapter whose data is ready: diffusion, linear algebra, calculus, optimisation, probability, classical ML, deep learning (all but two), LLMs (four of eight), and home and atlas | K0 (and X1 where named) |
| 3 | **X2** (GloVe) and **X3** (a real pretrained model's data), and the LLM chapters that need them | the user's OK to download and to install tooling |
| 4 | **R**: the final review, then fix lists back to agents | everything above |
| 5 | The integration decision (section 2.1), then porting into the site, track by track, under the existing slugs | R |

The order in which worlds are worked through in step 2 no longer matters for
correctness. If the budget limits how many agents run at once, the suggested
order is still foundations first: diffusion, linear algebra, calculus,
optimisation, probability, classical ML, deep learning, LLMs.

What happens to the current converted lessons: they stay live until their
world's chapter replaces them, track by track, under the same slugs, so no
page is ever half-converted.

## 6. Judging

- **The bar.** [art-direction.md](art-direction.md), section 3, plus a screenshot
  test (would someone share this frame?) and a five-second clip with no text.
- **The tag.** Each chapter's codex says exact, analogue or plain, and the lead
  checks it against the maths. No costume survives without maths inside.
- **Teaching.** Every chapter ends on a stated, checkable claim in one caption
  and in the codex. Awe is the door; the lesson is the room.
- **Devices.** A phone, a laptop, a projector, at least once per world.
- **Access.** Keyboard parity for the spark (arrow keys, Home and End, space to
  play); `aria-live` captions; reduced motion (the spark and scrub cut
  instead of springing, the grain and drift stop); a colour-vision check of
  every world's palette; text alternatives with the same claims.
- **Speed.** 60 fps on a mid-range phone, with fewer motes and a lower
  resolution when needed.

## 7. Risks

- **Authoring cost is large.** 46 scenes is a big job even with a kit. The
  flagship-first order means any finished prefix ships; if the cost bites, the
  fallback is eight flagships plus smaller chapters sharing the world's
  setting.
- **Costumes.** Some scenes risk becoming a skin: the infinity room and the
  beacon chain are **analogues**, and the codex says so; the kite, the
  lighthouse and the springs are the maths itself. Any scene that cannot
  name the maths inside it is cut.
- **Real data, real licences.** Language-model chapters need open weights or
  our own small models (GPT-2's licence is permissive, but check it; GloVe is
  a public-domain dedication). See section 2.3 for the open dependency. The data ships as small files, loaded
  only by the chapters that need them.
- **Phones.** The atlas (about 25 MB at 65k motes), bloom chain and float
  targets are heavy. A lower-mote path exists in Refocus and is untested on
  hardware. A still-frame fallback is part of the kit.
- **Sameness.** Eight worlds in one engine can blur together. The mediums and
  arrival colours differ on purpose, and each world gets a distinct flagship
  moment; if two feel alike in review, one is redesigned.
- **Teaching versus spectacle.** Refocus has one idea and no assessment. Each
  chapter needs its observation, its challenge and its codex, as the lessons
  have now.
- **The rose window.** It is the site's emblem in this plan (home and the
  singular-values chapter). If it reads as cliché in review, the emblem
  changes and the plan does not.

## 8. Decisions needed

1. **Sound.** An optional, off-by-default score per world (the lesson's
   quantity as the harmony) would add most of what *Journey*, Ikeda and Shinkai
   have. An earlier decision says no sound. Reverse it?
2. **Order.** With packages in parallel this matters only for budget; the
   default is foundations first.
3. **Flagship ownership.** *Answered 6 December 2026:* the user asked for
   the work to go to cheaper agents with only a final review, so flagships
   are packages like the rest; their specs are the most detailed.
4. **The skill.** The art direction is the content of the skill you asked for
   once satisfied. Write it now, or after the final review, when the kit is
   real?
5. **Downloads and tooling for real data.** *Answered 6 December 2026:*
   the user asked for the downloads and environments to be set up. GloVe is
   downloaded; X3 uses Python with CPU torch and transformers (chosen over
   Transformers.js because it reliably exposes attentions and hidden states).
