# Instruments of light: the plan for every lesson

> **Superseded in manner, 2026-12-06.** What each lesson teaches, and the
> exactness of its maths, still hold. How each is shown is now an eight-world
> plan in the Refocus style: see [worlds-plan.md](worlds-plan.md) and
> [art-direction.md](art-direction.md). An instrument on a bench is no longer
> the unit; a scene with a spark, a moment and a world is.

Adopted 5 December 2026; revised 5 December 2026 for visual fidelity, optical
and mathematical honesty, and **bespoke conceptual design per algorithm**. This
is the plan for turning all 46 lessons, in all eight tracks, into instruments
and sculptures of light. The case for the medium is in
[vision-review.md](vision-review.md); the three early sketches that tested the
grammar are in [../sketches/light/](../sketches/light/README.md). The project
record, [project.md](project.md), links here.

## 1. What changes, what stays

### One medium, many forms — never one cookie-cutter prop

Light is the **physical medium and visual grammar** of the whole site, not a
rule forcing all 46 algorithms to pretend to be a row of telescope lenses on a
rail. A decision tree is a spatial partition; an RNN is a temporal echo; a GAN
is a continuous sheet stretched over an adversarial terrain; BPE is subword
fusion under a finite context window; reverse diffusion is a probability flow
from static to structure. Forcing all of them into "a beam through glass circles
onto a rectangular plate" makes half the curriculum monotonous and obscures how
the algorithms actually work.

Instead, **each algorithm gets the spatial and mechanical form native to its
own mathematics** — grazing laser sights, wavefront media, resonant cavities,
stained-glass room slicers, 16-tree voting amphitheatres, concentric memory
rings, 3D receptive-field pyramids, gossamer latent sheets, laminar flow
tunnels, fusing letter crystals, clockwork rotary dials, and fog-of-war
lanterns — while every single one obeys the **same laws of light, colour and
conservation**.

Light is visible in two distinct regimes:

1. **In flight (chamber mist).** In a vacuum, beams between elements are
   invisible; drawn as crawling dots, they lag behind the hand and look like
   ants in a tube. Steady beams scatter faintly off chamber mist as smooth,
   zero-latency **mist ribbons** (analytical additive geometry tracking exact
   beam power instantaneously), seeded with sparse travelling photons from the
   pool and **shed streams** where blocked light scatters back into the haze.
2. **Where it lands or gathers (surfaces, filaments and reliefs).** Quantitative
   meaning — density, class mixing, histograms, caustics, contour waterlines,
   voronoi cells — is read on flat surfaces or sculpted reliefs so perspective
   never distorts density.

Stays:

- One persistent world across pages, the camera rig, and the HUD frame.
- **The law:** nothing is created, nothing is destroyed. Passive elements only
  redirect light; blocked light scatters into the haze; summoned light is drawn
  visibly from it.
- The pool, the allocator, Hilbert pairing and the track clouds. Active lessons
  borrow at most **65% of device capacity** so at least 35% of the surrounding
  nebula and track clouds remain alive, even on phones.
- The content language: data first, an observation log with a challenge per
  observation, live notes, and the codex.
- Pure, tested models, solvers and forms.

Goes:

- Generic 3D dot-scatter clouds, and the particle pilot's arbitrary cues
  (sparks, inside-out skin, error flicker, wall ripples).
- **Particle-dot equations (`glyphs.ts`).** Spending 1,600 pool photons (~18%
  of a phone's pool) on pixelated italic dot-text cannot render fractions or
  matrices cleanly, washes out on projectors, and reads as a stock WebGL text
  demo. Active step equations render in crisp build-time KaTeX in the HUD,
  reserving the photon pool strictly for light.
- Forced optical Rube-Goldberg contraptions (such as double-angle paraxial
  mirror bounces for basic derivatives, optometry glasses for Adam, unlabelled
  dots for BPE, or headless $\cos^2$ polarisation for RoPE).
- Most HUD controls: presets, morph sliders and view buttons give way to
  **pulling the result**, and empty right-hand HUD columns collapse so the
  stage breathes.

## 2. The language

### The grammar

Every cue is something light already does, so none needs a legend. Only **one**
cue across all 46 lessons asks for a single sentence of teaching, once:
**stops** (in the entropy lesson, paired with a visual halving step-wedge).

| The reader sees | It means | Visual & radiometric rule |
| --- | --- | --- |
| Brightness | Measure: probability, weight, density, area scale | Linear HDR radiance before tone mapping. Where a subtle step (e.g. $1.4\times$) matters, a photometer puts the two patches edge to edge |
| Glare halo (blaze) | Extreme concentration: caustics ($\det J = 0$), sharp focus, mode collapse | A soft, hue-preserving bloom skirt around regions above $4\times$ nominal flux, so intense single-class light **blazes** on SDR screens without turning white |
| Colour of light | Identity: class, lineage, or sign (never two roles in one lesson) | Two per lesson: the track's accent and counter, separated in luminance as well as hue |
| Pearl white | Both identities arrive together: merged, unsure, or indistinguishable | **Only ever from mixing** complementary identities. One dense colour stays at its pure hue; a 50/50 mix maps to clean opalescent white (`--color-ink`), lifted clearly above slate haze |
| Shadow / occlusion | A projection; a lost dimension; a causal mask | Every point along a ray lands on the same spot; blocked regions receive zero light |
| Mirror image | Orientation flipped ($\det < 0$) | An asymmetric shape (such as **F**) comes out reversed (**ꟻ**) |
| Blur + waist arcs | Uncertainty: possible worlds disagree; noise | Soft spatial spread framed by faint $\pm 1\sigma$ waist calipers `( )` when width is interactive |
| Focus | Certainty; noise turning into meaning; low temperature | Spread tightening into a crisp form |
| Long exposure | Change over time; samples or trajectories accumulating | Persistent luminous trails or developing histograms |
| Light in the wrong place | Error: misclassification, bias, overshoot | Lit colour landing on the wrong side of a boundary or off the target silhouette |
| Edge of light and shadow | A threshold; a decision boundary | Crisp edge for hard splits; soft penumbra for calibrated probabilities (sigmoid) |
| Stops of darkness | Bits: surprise ($-\log_2 q$), NLL loss | Each halving of light is $+1$ stop of darkness. Always paired with a reference **halving step-wedge** ($1, \tfrac{1}{2}, \tfrac{1}{4}, \tfrac{1}{8}\dots$) so stops are visually countable |
| Backward pulse / return lane | The pull: backward sensitivity / gradient | Travels backward along chords or in a parallel return lane, never muddying forward screens |
| Haze | Light not in use: the resting pool | Cool slate-blue motes (`--color-ink-faint`), receding in depth behind the stage |

### Radiometry: how colour, white and blazing coexist

1. **Accumulate strictly in linear RGB** inside a `HalfFloatType` buffer across
   the whole stage (removing per-sprite `#include <colorspace_fragment>` before
   `AdditiveBlending` in `engine.ts`, which previously gamma-inflated faint
   overlapping sprites $2\times$–$5\times$).
2. **Hue-preserving max-norm tone map.** For linear RGB $\mathbf{c} = (R, G, B)$,
   let $M = \max(R, G, B, \varepsilon)$ and $L = 1 - e^{-k M}$, outputting
   $(\mathbf{c}/M)\cdot L$. A single colour at $20\times$ density keeps its
   exact chromaticity $\mathbf{c}/M$ (vivid hue, **never white**), while
   complementary accent + counter sum to $R \approx G \approx B$, producing
   **pearl white at every intensity**.
3. **High-flux glare skirt.** Excess linear radiance $\max(0, \mathbf{c} -
   M_{\text{blaze}})$ feeds a cheap 2-mip bloom pass before tone mapping, so
   caustics and mode-collapse knots radiate a luminous halo without washing out
   their core hue.

### Colour-vision and projector safety

- **Luminance & geometric separation.** Because `cyan`+`coral` and
  `mint`+`magenta` lie near protan/deutan confusion axes at equal lightness,
  every two-identity scene enforces $\Delta L \ge 0.12$ between its two
  channels and pairs colour with spatial or structural distinction (laminar
  bands, solid vs open-core star markers, dual rails).
- **Accessible & Projector modes.** Header toggles offer a universal blue/amber
  CVD-safe palette and a **Projector Mode** for classrooms (boosting hairline
  width `1.2 → 2.0 px`, apparatus alpha `0.12 → 0.38`, and photon exposure
  $1.6\times$).

### Signs and quenching (negative values)

1. **Dual hues on separate rails, chords or faces** when inspecting signed
   components directly (e.g. front vs back of the dot-product vane, excitatory
   violet vs inhibitory lime network chords, signed slope strips).
2. **Signed quenching at a collector (`analogue`, stated in codex)** whenever
   positive and negative contributions combine into a scalar field (SVD's
   reconstructed photograph, ReLU wedge subtraction, or an edge-detecting
   convolution map): negative flux **subtracts** from positive flux
   ($I_{\text{net}} = I_+ - I_-$) before rendering, so flat bright areas under
   an edge kernel cancel to **true dark (zero)** instead of mixing into a false
   white!
3. **Signed position** either side of a zero mark when a lesson already uses
   its two colours for data classes.

### The verb: pull the result

The reader grabs an outcome (a star's image, a tangent laser on a wall, a
curve's silhouette, a Voronoi query ring, a word's beam, a $\pm 1\sigma$ waist
caliper `( )`) and drags:

- **Kinematic pull** (exploring geometry): damped Gauss–Newton
  $(J^\top W J + \lambda I)^{-1} J^\top W (\mathbf{y}^* - \mathbf{y})$, giving
  exact pin-weighted solves on linear maps and smooth, singularity-safe gearing
  on nonlinear ones.
- **Training pull** (lessons about learning dynamics): true gradient steps so
  vanishing gradients genuinely stall and dead units genuinely block.
- **Visual affordances:** quiet optical reticles on draggable targets, faint
  $\pm 1\sigma$ **waist calipers `( )`** on soft clouds/blurs, and a thin
  luminous **tension filament** between pointer and outcome whenever pins, rank
  limits, saturation or a KL tether resist the hand. Full keyboard support
  (`Tab`, arrows, `Shift`, `R`) with polite `aria-live` narration.

### Distinct visual families across the eight tracks

To prevent visual fatigue across 46 lessons, each track has a **signature
spatial archetype**, and every lesson within a track uses a distinct apparatus
silhouette:

| Track | Signature spatial world | How its lessons vary visually |
| --- | --- | --- |
| **Linear algebra** | **Geometric beams, media & 3D optical rail** | Solar vane (`vectors`) · Wavefront media (`norms`) · Sliding rail lenses + shadow strip (`matrices`) · Polar lighthouse + laser cavity (`eigenvectors`) · Crossed plaid slides + spectrum bank (`svd`) |
| **Calculus** | **Grazing lasers, local headlights & sculpted terrains** | Grazing tangent laser (`derivatives`) · Waterline terrain + raking sun (`gradients`) · Branching DAG circuit (`chain-rule`) · Warped caustic window + loupe (`jacobians`) · Osculating parabolic headlight + valley bounce (`taylor`) · Inertia comets + grid-stretching bowl (`optimisers`) |
| **Probability** | **Refractive rain, cascades & halving wedges** | Wave-glass rain shaper (`distributions`) · Laminar sieve gate + zoom frame (`bayes`) · Multi-tier custom-lamp waterfall (`lln-clt`) · Binary splitter tree + step-wedge (`entropy`) · Coincidence slits + 2D parameter sky (`mle`) |
| **Classical ML** | **2D data arenas partitioned by shadows, waves & shutters** | Quadratic light-springs + penumbra (`regression`) · 30-world curve bundle (`bias-variance`) · Voronoi wave collisions + $k$-sonar (`knn`) · Load-bearing margin pillars + 3D bowl (`svm`) · Orthogonal stained-glass shutters (`trees`) · 16-tree voting amphitheatre (`forests`) |
| **Deep learning** | **Creased spaces, chord webs, 3D pyramids & echo rings** | Hinged ReLU wedges creasing curves/rings (`universal-approx`) · Chord web sculpting 2D XOR (`backprop`) · 3D receptive-field pyramids across image planes (`conv`) · Concentric pulsing memory & vault rings (`rnn-lstm`) · 100-plate residual tunnel (`residuals`) · Navigable nebula sky (`vae`) · Gossamer latent sheet over searchlight hills (`gans`) |
| **Diffusion** | **Focus plates, posterior cones & 3D time-flow tubes** | Icon dissolve + schedule strip (`forward`) · Downward posterior cone + Tweedie compass (`score`) · $t \in [1,0]$ laminar DDIM vs braided DDPM flow tube (`reverse`) · Score-repulsion lever (`guidance`) · Single-spot noise-arrival bullseye (`training`) |
| **LLMs** | **Legible typography fused with spotlights, dials & highways** | Fusing letter-crystals under context window (`bpe`) · 3D star-dome over deceptive 2D shadow (`embeddings`) · Amphitheatre reading-arc + Value tint (`attention`) · Clockwork RoPE dials + prismatic heads (`positional`) · 4-column highway: bridges vs vaults (`block`) · Teacher-forcing waterfall + scaling ray (`training`) · Iris fan + looping/branching rollout (`decoding`) · Preference arena + KL tether (`rlhf`) |
| **Optimisation** | **Dark fog-of-war landscapes explored by finite budgets** | 30-lantern fog-of-war peaks (`local-search`) · Generational beam-splicing constellations (`ga`) · Comet flock + memory tethers + beacon (`pso`) · Cooling Boltzmann magma wells (`annealing`) |

## 3. Shared optical primitives (`src/features/field/optics/`)

Even though each lesson has a distinct conceptual form, they assemble from a
compact, shared ~35 KiB kit on top of `src/features/field/`:

1. **Stage HDR & glare pipeline (`engine.ts`).** Scene-wide `HalfFloatType`
   linear accumulation + 2-mip glare skirt + max-norm hue-preserving tone map;
   per-slot critical damping ($\zeta = 1.0$) or kinematic placement alongside
   elastic springs; ~200 foreground bokeh quads for the resting nebula; 65%
   lesson borrow cap.
2. **`OpticalForm` contract.** Extends `FieldForm` with analytical **mist
   ribbons** (beams, chords, cones, trajectories), **2D `HalfFloatType`
   surfaces** (live screens, long-exposure plates, GPU separable Gaussian blur,
   optional signed quenching; half-res on phones), **sculpted height-field
   meshes** with contour waterline shaders, and **`fwidth` SDF hairlines**
   (anti-aliased glass profiles, shutters, rotary dials, reticles, waist
   calipers `( )`, tension filaments).
3. **Pure optical & geometric solvers (`tracer.ts`, `solvers.ts`, `usePull.ts`).**
   Tested pure maths for beam widths, refractions, wavefronts, damped
   Gauss–Newton kinematic pulls and SGD training pulls.
4. **Shared gauges in the world.** Edge-to-edge **grease-spot photometer**,
   **halving step-wedge** ($0, 1, 2, 3, 4\dots$ stops = bits), and **backward
   return pulses**.
5. **Responsive stage & HUD.** Empty right-hand panels in `HudSceneLayout`
   collapse so wide scenes get ~`75vw` on desktop; sequential flows rotate
   top-to-bottom on portrait phones (`< 640 px`) with a docked compact
   observation card so touch interaction never scroll-traps or hides the active
   challenge.

## 4. Lessons, track by track

Each lesson keeps its curriculum question and step progression. "Sketch" marks
lessons introducing new visual mechanics that get a standalone HTML prototype
in `sketches/light/` before porting. "Elsewhere" names the best-known existing
explainer and what is uniquely visible here.

---

### Track 1: Linear algebra (`cyan` & `coral`)

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Vectors and the dot product | Collimated beam intercepted by a tilting two-sided solar vane | true, analogue | yes |
| Norms and projections | Expanding wavefronts in three media + overhead shadow ray | analogue, true | yes |
| Matrices as transformations | $2\times 2$ lenses sliding on a 3D rail onto a 2D screen + 1D neuron strip | true | update `matrices.html` |
| Eigenvectors | Polar lighthouse alignment flares + Fox–Li resonant laser cavity | true | yes |
| SVD and low rank | 3-stage star-ring decompose rail + crossed-slit projectors on quenching plate | true, analogue | yes |

#### Vectors and the dot product

`vectors-and-dot-product` · live

**Concept & visual.** A collimated beam of flux density $|\mathbf{a}|$ shines
across a **tilting two-sided solar vane** of width $|\mathbf{b}|$. The slice of
beam physically intercepted by the tilted vane has width $|\mathbf{b}|\cos\theta$,
so caught light is $|\mathbf{a}||\mathbf{b}|\cos\theta = \mathbf{a}\cdot\mathbf{b}$
(`true`). At exact $90^\circ$ the beam skims edge-on and **zero rays hit the
vane**; past $90^\circ$ it strikes the coral-coated back face (`analogue` for
negative sign).

**Pull.** Pull the vane's brightness up or flip its hue on the photometer; the
lamp swings toward or away from the vane's normal.

1. **Two arrows.** Turn and scale beam $\mathbf{a}$ and vane $\mathbf{b}$; see
   caught rays peak face-on, vanish edge-on at $90^\circ$, and light the coral
   back face past $90^\circ$.
2. **Projection is the caught slice.** Faint marginal ticks show the beam slice
   width $|\mathbf{b}|\cos\theta$: geometric shadow and caught flux are one and
   the same physical width.
3. **Length vs direction.** Equalise lamp power and vane width: only the angle
   $\cos\theta$ remains (cosine similarity).
4. **Similarity as ranking.** Sweep one query beam across an arc of labelled
   word vanes; the best-aligned words blaze brightest.

**Elsewhere.** 3Blue1Brown's projected arrows. New: dot product felt physically
as how much sunlight a tilted solar vane catches, vanishing edge-on with no
legend.

#### Norms and projections

`norms-and-projections` · live

**Concept & visual.** Distance is **first-arrival time of a wavefront** in
three distinct media: open mist ($L_2$ circular wave), an orthogonal fibre grid
where light must run along $x$ then $y$ ($L_1$ diamond wave), and two
perpendicular sweeping light curtains where a point lights only once *both*
curtains reach it ($L_\infty = \max(|x|,|y|)$ square wave). Projection is an
overhead lamp casting a point's shadow onto a line.

**Pull.** Slide the shadow along the line (tilting the lamp and watching the
point-to-shadow ray hit minimum length at $90^\circ$); in step 4, drag the
constraint line against the $L_1$ diamond and feel the first-touch flash **lock
stubbornly onto the axis corner**.

1. **Three arrival times.** One origin flash, three wavefront shapes, always
   ordered $\|x\|_\infty \le \|x\|_2 \le \|x\|_1$.
2. **Unit balls.** Freeze the wavefront at $t = 1$: diamond, circle, square.
3. **Orthogonal projection.** Swing the lamp: shortest residual ray and $90^\circ$
   shadow happen together.
4. **Why $L_1$ gives sparsity.** Grow the origin wavefront until it first
   kisses a line of valid solutions: the $L_2$ circle touches anywhere; the
   $L_1$ diamond snaps onto an axis where one coordinate is strictly zero.

**Elsewhere.** Static ESL textbook diamonds. New: norms as physical wavefront
propagation and Lasso sparsity felt as corner-locking under your hand.

#### Matrices as transformations

`matrices-as-transformations` · live, the pilot

**Concept & visual.** A 3D optical rail carrying a $2\times 2$ anamorphic
**Lens A** (joined by **Lens B** in step 5) between a source star-plate and a
flat **2D Image Screen**, with a **1D Neuron Shadow Strip** along the bottom
edge collecting vertical projections onto $x'$. Keeping the map $2\times 2$ on
a flat screen while making the *bench* 3D gives exact $1/|\det A|$ surface
brightness (no hidden depth axis), locks space cleanly with two pins, and lets
lenses physically swap order on the rail.

**Pull.** Drag any star's image on the 2D screen (Lens A solves live); tap up
to **two** independent stars to pin them.

1. **Two basis pins lock the plane.** Drag one star and all stars follow; pin
   two independent stars and pull a third — a tension filament stretches while
   space stays **rigidly locked**.
2. **A neuron sees a 1D shadow.** Vertical rays drop from two tilted bands of
   cyan and coral stars onto the 1D strip, mixing to **pearl white** where they
   overlap; turn space until the shadows part cleanly at $x' = 0$.
3. **Determinant is inverse brightness ($1/|\det A|$).** Switch to an asymmetric
   two-colour **F**: stretch to $2\times$ area and brightness halves; squeeze
   and it blazes; pull through $\det A < 0$ and **F** flips through a line into
   mirrored **ꟻ**.
4. **Rank collapse ($\det A = 0$).** Space crushes onto a **blazing 1D caustic
   line**, mixing overlapping cyan and coral into irreversible white that a
   second lens behind it cannot unmix.
5. **Order matters ($AB \ne BA$).** Physically **slide Lens A past Lens B along
   the 3D rail** and watch the screen image rearrange while total area scale
   $|\det(AB)|$ stays constant.
6. **Where flat walls end.** A **2D cyan core inside a coral ring**: every
   linear stretch or turn leaves cyan's 1D shadow trapped inside coral's
   (white centre), motivating nonlinear creases in Deep Learning.

**Elsewhere.** 3Blue1Brown ch. 3–6. New: linear readout as a literal 1D shadow
strip, physical lens swapping on a rail, and linear inseparability in one
glance.

#### Eigenvectors

`eigenvectors` · live

**Concept & visual.** First, a sweeping **polar lighthouse spoke** $\mathbf{v}$
overlaid on the same screen with its transformed ray $A\mathbf{v}$ so alignment
($A\mathbf{v} = \lambda\mathbf{v}$) produces an unmistakable **collinear
flare**; second, a **Fox–Li laser cavity** bouncing rays back and forth through
$A$ between two mirrors with gain saturation until only the dominant eigenmode
survives.

**Pull.** Turn a resonant flare line to rotate eigenvectors $V$ at fixed
$\Lambda$; pull the tip along a flare to change $\lambda$.

1. **Circle to ellipse.** Unit ring deforms into an ellipse; most spokes turn.
2. **Alignment flares.** Sweep $\mathbf{v}$: where $A\mathbf{v}$ lines up with
   $\mathbf{v}$ (or shoots $180^\circ$ opposite in coral for $\lambda < 0$),
   spoke and image superpose and flare; a rotation matrix never flares.
3. **Eigenvalues as stretch.** Reach along each flare scales by $|\lambda|$.
4. **Power iteration in a laser cavity.** Flood the mirror cavity from all
   angles: round-trip after round-trip, energy funnels into the eigenvector
   with largest $|\lambda_1|$ (circulating endlessly if eigenvalues are
   complex).

**Elsewhere.** Static span lines. New: eigenvectors discovered by sweeping
superposition flares and laser mode lock-in (`true`).

#### SVD and low rank

`svd-low-rank` · live

**Concept & visual.** Part 1: three spaced elements on the rail ($V^\top$
rotator/Dove-mirror, $\Sigma$ orthogonal cylinder stretch, $U$ rotator) acting
on a **two-colour starred ring** (so rotating a circle is clearly visible!).
Part 2: a bank of **crossed-slit projectors** ($\mathbf{u}_k \mathbf{v}_k^\top$
plaid slides) whose lamp brightnesses show $\sigma_1 \ge \sigma_2 \ge \dots$,
shining onto a **quenching monochrome plate**.

**Pull.** Pull either semi-axis of the ellipse ($\sigma_1, \sigma_2$), or slide
the top-$k$ aperture across the row of projector lamps.

1. **Turn, axis-stretch, turn.** Watch $V^\top$ align the singular stars onto
   the axes, $\Sigma$ stretch horizontally/vertically, and $U$ place the
   ellipse.
2. **Singular values = semi-axes.** Pull $\sigma_2 \to 0$ to flatten into a
   rank-1 line.
3. **Crossed slits multiply into a rank-1 plaid.** Vertical slit mask
   $\mathbf{u}_1$ crossed with horizontal slit mask $\mathbf{v}_1^\top$ passes
   $u_{1i}v_{1j}$ (`true`).
4. **Few bright projectors hold the picture.** Lamp brightnesses drop off
   rapidly ($\sigma_k$); signed slides ($k \ge 2$) **quench** excess light on
   the summed plate (`analogue`) to carve crisp dark sky and stars from a
   handful of rank-1 plaids.

**Elsewhere.** Rank-$k$ image sliders. New: outer products as crossed optical
slits and singular values as physical lamp intensities.

---

### Track 2: Calculus for AI (`lime` & `violet`)

*(Redesigned: drops the confusing double-angle paraxial mirror bounce and
occluding 3D ceiling screens in favour of direct grazing tangent lasers,
osculating parabolic headlights, waterline terrains, and coordinate-stretching
bowls.)*

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Derivatives | Grazing tangent laser sight skimming a luminous curve onto a slope wall | plain, true | yes |
| Gradients | Sculpted 3D contour-waterline terrain + raking horizon sun | true | yes |
| Chain rule and computational graphs | Branching DAG optical circuit with cross-couplers & backward echo | analogue | `backprop.html` |
| Jacobians | Warped glass window casting swimming-pool caustics + local zoom loupe | true | yes |
| Taylor and curvature | Local parabolic headlight revealing a dark curve + bouncing valley step arcs | plain | yes |
| Gradient descent and optimisers | Heavy inertia comets & axis-stretching bowl on a canyon basin | plain, true | shared |

#### Derivatives

`derivatives` · live

**Concept & visual.** The function $y = f(x)$ glows as a crisp filament in the
dark. Two stars at $x$ and $x+h$ aim a **taut laser sight** straight through
both points across the stage onto a vertical **slope scale** on the right (lime
above level for $+$, violet below level for $-$, white tick at $0$). No
double-angle reflection distortion, works cleanly at *every* steepness.

**Pull.** Grab the laser spot on the slope wall and slide it up or down — the
star glides along $f(x)$ to find where the curve has that exact slope! Aim it
dead level ($0$) and it snaps onto a peak or valley.

1. **Secant sightline.** Move the two stars apart: the laser aims by average
   rise over run.
2. **Fuse into the grazing tangent.** Slide $h \to 0$: the two stars merge and
   the beam skims tangentially along the curve at $x$.
3. **Sweep $f'(x)$.** Glide $x$ left-to-right: a companion strip records the
   laser's height on the slope wall, drawing the derivative function $f'(x)$
   live.
4. **Flat at extrema.** At peaks and valleys the beam shoots **dead horizontal**,
   crossing zero on the slope strip.
5. **Kink discontinuity.** Switch to a hinged `ReLU` / `|x|` filament: sliding
   through the corner makes the laser **snap instantaneously** across an unlit
   angular gap — no single slope exists at the kink.

**Elsewhere.** Passive secant-line animations. New: pulling the desired slope
to hunt for stationary points, and kinks seen as an angular jump gap.

#### Gradients

`gradients` · live

**Concept & visual.** A sculpted dark 3D terrain $z = f(x, y)$ sliced by
glowing horizontal **contour waterlines**, illuminated by orthogonal cutting
planes and a low **raking sun on the horizon** whose Lambertian hill-shading at
any point is literally $\nabla f \cdot \mathbf{u}$ (`true`).

**Pull.** Drag the horizon sun around the compass (feeling brightness at the
probe peak when shining straight uphill along $\nabla f$), or drag the probe
across contours.

1. **Axis slices.** Two translucent planes cut the terrain along $x$ and $y$,
   each showing its own grazing tangent laser ($\partial f/\partial x$,
   $\partial f/\partial y$).
2. **Combined uphill vector.** Combining both tilts aims straight uphill,
   lengthening where contour waterlines crowd close together.
3. **Right angles to waterlines.** Slide along a glowing waterline $f(x,y)=c$:
   zero height change along the shore means all steepness points $90^\circ$
   across it.
4. **Directional derivative as raking light.** Orbit the low horizon sun
   $\mathbf{u}$: terrain brightness at the probe follows $\nabla f \cdot
   \mathbf{u}$ (`true`), brightest uphill, grazing-dark along the contour, in
   shadow downhill.
5. **Steepest-descent streams.** Release photons on the hills: long-exposure
   streamlines cross every waterline at $90^\circ$ into the basin.

**Elsewhere.** 2D arrow grids. New: directional derivatives seen physically as
raking hill-shading on glowing waterline contours.

#### Chain rule and computational graphs

`chain-rule-computational-graphs` · live

**Concept & visual.** A **branching 2D optical DAG** (not just a straight pipe:
inputs $w, x$ meet at a **cross-coupler multiplier** $u = wx$, join $b$, split
into two branches or pass a **saturable gate** $\sigma(z)$ to hit a photometer
against target $y$), with backward sensitivity echoing right-to-left along a
parallel return path at every edge.

**Pull.** Pull the output photometer toward $y$; watch the backward pulse
divide, scale, swap at multipliers, sum at fan-out junctions, and match brute
finite-difference nudges.

1. **Forward wave.** Inputs light each node left-to-right as operations fire.
2. **Unit seed at the loss.** Pulling seeds unit sensitivity at the end.
3. **Local slopes scale the echo.** Each node attenuates or amplifies the
   returning pulse by its local derivative ($1$ at $+$, $\sigma'(z)$ at
   squash).
4. **Multipliers swap, splits sum.** At $u = wx$, $w$'s return branch is scaled
   by $x$'s forward brightness (and $x$'s by $w$'s); at a splitter, two
   returning branches add (cancelling if opposite-signed).
5. **Dead ReLU shutter.** Drop $z < 0$ on a ReLU gate: the shutter snaps shut,
   blocking both forward light and backward echo so upstream weights freeze.

**Elsewhere.** Static micrograd boxes with decimals. New: swapped multiplier
sensitivities and branch summation seen as live bidirectional light pulses.

#### Jacobians

`jacobians` · live

**Concept & visual.** A uniform grid of light shines through a smooth **warped
2D glass sheet** $F(x, y)$ onto a flat screen, paired with a draggable
**magnifying loupe**. Flux conservation makes screen brightness exact
$1/|\det J(x, y)|$, and folds where $\det J = 0$ form **swimming-pool
caustics** (`true`).

**Pull.** Move and shrink the loupe aperture across the warp, or pull the
local parallelogram inside the loupe.

1. **Curved grid, varying brightness.** Stretched patches dim; compressed
   patches brighten.
2. **Local linearity.** Shrink the loupe: curved grid lines inside straighten
   into an exact flat parallelogram.
3. **$J$ is the local $2\times 2$ lens.** The loupe's parallelogram has columns
   $\partial F/\partial x$ and $\partial F/\partial y$ — identical to Lesson 3.
4. **Area scale & caustics.** A swirl ($\det J = 1$) twists grid cells at
   constant brightness; a fold ($\det J = 0$) piles rays into **blazing caustic
   ridges** and flips a tiny **F** mirrored across the fold.
5. **Saturated $\tanh$ squish.** Two star classes pushed into $\tanh$ corners
   pile onto blazing perimeter rims where $\det J \to 0$, killing backward
   gradients.

**Elsewhere.** colah's warped grids. New: $|\det J|^{-1}$ read directly as
brightness and singular Jacobians as real optical caustics.

#### Taylor and curvature

`taylor-and-curvature` · live

**Concept & visual.** The true curve $f(x)$ lies **hidden in shadow** except
where illuminated by your probe star at $a$! Switching orders projects a
**local approximation headlight** out into the dark ($0$th flat ray, $1$st
tangent ray, $2$nd **glowing osculating parabola** whose curvature $\kappa =
f''(a)$ shapes the bowl), while gradient steps fire as **luminous bouncing arcs
across the valley walls**.

**Pull.** Pull the step landing spot (tuning learning rate $\eta$) or slide $a$
along the bumpy terrain to watch the parabolic headlight tighten, widen, or
flip upside-down on hills.

1. **Value & tangent headlight.** Tangent ray hugs $f$ locally, then shoots off
   into the dark wherever the curve bends.
2. **Curvature shapes a parabolic bowl.** Adding $\tfrac{1}{2}f''(a)(x-a)^2$
   bends the headlight into a glowing parabola hugging the valley, marking its
   predicted bottom (Newton's step, $\eta = 1/f''(a)$).
3. **Calm descent ($\eta < 1/\lambda$).** Luminous hops walk down one wall to
   the floor; at $\eta = 1/\lambda$ a single leap lands dead-centre at the
   bottom.
4. **The $2/\lambda$ stability wall.** Raise $\eta$ past $1/\lambda$: hops leap
   *across* to the opposite wall in a diamond web; pass **$\eta = 2/\lambda$**
   and **each bounce lands higher up the opposite wall than it started**,
   spiralling upward in a blazing diverging fan!
5. **Changing & negative curvature.** Slide onto a steep wall (safe $\eta$
   suddenly diverges!) or a hilltop ($f'' < 0$: the parabola flips convex with
   no minimum at all).

**Elsewhere.** Overlapping static polynomials. New: local Taylor models as a
headlight into an unlit landscape, and $\eta > 2/\lambda$ seen as bounces
climbing valley walls.

#### Gradient descent and optimisers

`gradient-descent-optimisers` · live

**Concept & visual.** Four distinct physical behaviours on a sculpted dark
valley: **SGD** as a memoryless spark pinballing between steep canyon walls;
**Momentum** as a **heavy comet with glowing velocity wake** banking smoothly
down the canyon floor; and **RMSProp / Adam** shown by **visibly rescaling the
coordinate grid around the runner** (compressing the steep axis and stretching
the shallow axis so a narrow $12:1$ canyon **opens into a round isotropic
bowl**!).

**Pull.** Pull the trajectory wake to feel step size $\eta$ and inertia $\beta$,
or **rotate the canyon $45^\circ$** to test axis-aligned rescaling!

1. **Ravine zig-zag.** Steep walls kick SGD back and forth while flat floor
   barely nudges it forward.
2. **Momentum cancels cross-kicks.** Heavy comet wake damps wall-to-wall
   bounces and compounds down-valley speed.
3. **Adaptive steps reshape the canyon — along the axes!** Watch RMSProp/Adam's
   local coordinate frame stretch the canyon into a round bowl so steps head
   straight to the minimum; **rotate the canyon $45^\circ$** and axis-aligned
   rescaling can no longer untilt the diagonal walls!
4. **Rosenbrock's curved bobsled.** Momentum banks high round the banana bend
   while Adam continuously adapts coordinate scales.
5. **Saddle escape by thermal jitter.** Exact paths stall on a saddle ridge;
   mini-batch gradient tremble shakes the crowd off down the steep exit.

**Elsewhere.** Distill's momentum plots. New: Adam/RMSProp understood visually
as axis-aligned space rescaling (connecting back to Linear Algebra, including
its $45^\circ$ blind spot).

---

### Track 3: Probability (`amber` & `periwinkle`)

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Distributions and sampling | Vertical rain refracted through a sculptable wave-glass ($F^{-1}$) | true | yes |
| Bayes' rule | 1,000-thread laminar sieve gate + zoom frame; stacked Beta wedge filters | true | yes |
| LLN and CLT | Multi-tier waterfall where every bounce draws from your custom painted lamp | true | yes |
| Entropy, cross-entropy and KL | Binary 50/50 beam-splitter tree linked to fixed-power spotlights & step-wedge | true, analogue | yes |
| Maximum likelihood | Fixed-power spotlight over finite-slit sensors + series-product parameter sky | true | no |

#### Distributions and sampling

`distributions-and-sampling` · live

**Concept & visual.** Uniform vertical rain ($U \sim \mathcal{U}(0,1)$) falls
through a **sculptable refractive wave-glass ($F^{-1}$)** that bends rays so
they bunch into bright peaks and thin out in tails on the floor plate below
(`true`).

**Pull.** Sculpt the density profile directly on the floor plate (watching the
wave-glass curve reshape into $F^{-1}$ above it), or slide shutter blades
$[a, b]$ to measure caught flux.

1. **Probability is caught energy, not peak height.** Narrow tall spike vs wide
   shoulder: window flux shows area.
2. **CDF collector.** Sweep one shutter left-to-right; a vertical bar fills
   with total flux passed so far, tracing $F(x)$.
3. **Inverse-CDF refraction.** Wide bands of uniform ceiling rays compress into
   narrow, bright strips on the floor wherever $F$ is steep.
4. **Single-photon exposure.** Switch from continuous sheet to discrete drops:
   random speckles develop smoothly into the exact sculpted profile.

**Elsewhere.** Seeing Theory's axis drops. New: inverse-transform sampling as
physical ray compression through a sculpted lens.

#### Bayes' rule

`bayes-rule` · live

**Concept & visual.** A **laminar two-colour ribbon** (10 periwinkle threads
beside 990 amber threads — widths immediately readable without counting dots!)
hits a **sieve filter** ($90\%$ periwinkle passes; $95\%$ of amber scatters into
haze, leaving $50$ amber threads), followed by an **auto-framing window** that
expands the surviving $59$ threads back to full width ($P(H\mid +) \approx 15\%$).

**Pull.** Grab the periwinkle/amber **divider** inside the posterior window and
pull it to $50\%$: watch the sieve tighten its false-positive rate down to
$\sim 0.9\%$ to overcome the $1\%$ base rate!

1. **Base-rate ribbon.** $1\%$ sliver vs $99\%$ wide band.
2. **Filter & re-frame.** Most amber scatters away, yet the surviving $5\%$ of
   a huge band still outweighs $90\%$ of a tiny sliver $5:1$.
3. **Prior vs specificity.** Pull either the incoming prior divider or the
   posterior divider.
4. **Sequential Beta focusing.** Spread $\theta \in [0, 1]$ across a beam and
   drop graded wedge filters ($\theta$ for heads, $1-\theta$ for tails) flip by
   flip: belief narrows into a sharp beam on the true coin bias.

**Elsewhere.** Icon grids. New: laminar proportional ribbons + optical
re-framing + sequential filter focusing.

#### The law of large numbers and the central limit theorem

`lln-and-clt` · live

**Concept & visual.** A **generalised Galton waterfall of light**: paint *any*
bizarre, skewed, or two-horned distribution at the top ($n = 1$), and watch
photons cascade down stacked horizontal tiers ($n = 2, 4, 8, 30$) where **each
tier adds an independent jump from your painted shape** (convolving the glow by
itself!) and rescales width onto $\mu$ inside $\pm 1\sigma/\sqrt{n}$ **waist
calipers `( )`**.

**Pull.** Paint horns or skew at the top, or squeeze the bottom tier's waist
calipers `( )` to half width (requiring $4\times$ the draws!).

1. **Any wild shape at $n = 1$.** Two-horned or cliff-skewed profile.
2. **Running-mean star trails.** Individual running averages wander wide early,
   then funnel inside a $1/\sqrt{k}$ envelope onto $\mu$.
3. **Horns melt down the waterfall.** Watch tier $n=2$ grow three bumps, $n=5$
   round out, and $n=30$ become a smooth Gaussian bell as waist calipers focus
   onto $\mu$.
4. **One universal bell.** Three wildly different top lamps calibrated to equal
   $(\mu, \sigma)$ all land on the **exact same bell** at the bottom when
   magnified by $\sqrt{n}$.

**Elsewhere.** Symmetric 50/50 pegboards. New: a cascade where every step draws
from *any* custom non-Gaussian shape you paint, visibly melting asymmetries
into a Gaussian.

#### Entropy, cross-entropy and KL

`entropy-cross-entropy-kl` · live

**Concept & visual.** Left: a **binary $50/50$ beam-splitter tree** showing why
depth $d$ receives $2^{-d}$ of the light ($d$ halvings = $d$ **stops of
darkness** = $d$ yes/no bits). Right: **fixed-power spotlights** $q_i$ shining
on outcome targets that flash at true rates $p_i$, read against a **countable
halving step-wedge** ($0, 1, 2, 3, 4\dots$ stops).

**Pull.** Pull one word's spotlight brighter; fixed power dims the others, and
the expected-darkness needle on the step-wedge moves live.

1. **Stops = bits.** $1/2 \to 1$ stop, $1/8 \to 3$ stops on the step-wedge.
2. **Entropy floor $H(p)$.** Matching $q = p$ achieves the brightest possible
   expected landings; any tweak darkens the average.
3. **KL is wasted light ($D_{\mathrm{KL}} \ge 0$).** Over-lighting rare words
   starves frequent words by extra stops; swap $p \leftrightarrow q$ to see
   asymmetry.
4. **One-hot cross-entropy.** When one true word arrives, loss is simply how
   many stops dark that single word sat.

**Elsewhere.** colah's code blocks. New: surprise grounded physically in
countable photographic stops and fixed lamp wattage.

#### Maximum likelihood

`maximum-likelihood` · live

**Concept & visual.** A focusable Gaussian **spotlight** $(\mu, \sigma)$ of
**fixed total wattage** shining onto **finite-width slits** ($\Delta x$) at data
points $x_1 \dots x_n$, linked beside a **2D $(\mu, \sigma)$ parameter sky**
lit by the **series product** $\prod_{i=1}^n P_i = 2^{-\sum \text{stops}_i}$
(passing a test beam through all $n$ slit captures *in series*, never summing!).

**Pull.** Move $(\mu)$ or focus $(\sigma)$ the spotlight, or drag an outlier
slit far away and watch the MLE star move across the parameter sky.

1. **Missing one slit kills the series beam.** Leaving any point in the dark
   adds huge stops of attenuation.
2. **Fixed-wattage $\sigma$ trade-off.** Too narrow misses outer slits; too
   wide dims *every* slit.
3. **The $(\mu, \sigma)$ sky.** Along $\sigma \to 0$ the sky is **pitch black**
   (no single-point density blowup!), rising to one bright MLE peak at
   $(\hat\mu, \hat\sigma)$.
4. **Outlier leverage.** Drag one slit far right: to keep it lit, the spotlight
   both shifts and widens.

**Elsewhere.** 1D Gaussian curves. New: series-slit multiplication explaining
visually why likelihood multiplies rather than adds.

---

### Track 4: Classical machine learning (`coral` & `cyan`)

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Regression | Elastic squared-light tiles on a laser lever + 3D shadow + sigmoid penumbra | true, analogue | no |
| Bias, variance and overfitting | 30 parallel-world curve filaments superposed on one exposure plate | true | no |
| $k$-nearest neighbours | Colliding Voronoi wavefronts + interactive expanding $k$-sonar ring | analogue | yes |
| Support vector machines | Load-bearing pillar stars bracing a clear margin beam + 3D bowl shadow | plain, true | no |
| Decision trees (planned) | Orthogonal stained-glass guillotine shutters + synchronised splitter tree | analogue | yes |
| Random forests (planned) | Amphitheatre of 16 jittery mini-tree projectors converging on one canvas | true | yes |

#### Regression

`regression` · live

**Concept & visual.** Part 1: a taut laser rod through 2D data, tethered
vertically to each point by **glowing geometric squares** that summon haze as
error grows and release it as error shrinks — paired in step 2 with a 3-point
**split view** linking 2D data space to the **3D observation-space shadow**
($\mathbf{y} \in \mathbb{R}^3$ projected orthogonally onto the 2D model plane).
Part 2: a soft **coral-to-cyan penumbra curtain** for logistic regression.

**Pull.** Pull the laser rod (or drag an outlier star to feel its quadratic
square wrench the lever); pull the penumbra's edge and width in logistic mode.

1. **Quadratic light-squares.** Error is literal lit square area.
2. **Minimum glare = orthogonal shadow.** Dual view cleanly links 2D residuals
   to the $90^\circ$ shadow in $\mathbb{R}^3$.
3. **Outlier torque.** Doubling miss distance quadruples square area and pull.
4. **Logistic penumbra.** Direction of $w$ aims the curtain; $\|w\|$ sharpens
   the penumbra from wide fog to crisp edge.
5. **Cross-entropy stops.** Confident wrong stars deep in the opposite colour
   pay steep stop penalties.

**Elsewhere.** Setosa's squares. New: dual-space shadow link + penumbra width
as logistic confidence.

#### Bias, variance and overfitting

`bias-variance-overfitting` · live

**Concept & visual.** Thirty parallel universes each draw fresh noisy stars
around a faint true-curve hairline and project their fitted polynomial filament
onto **one shared long-exposure plate**, framed by **waist calipers `( )`**.

**Pull.** Squeeze the blurred filament bundle's waist calipers `( )` (raising
ridge penalty $\lambda$ or lowering degree): watch the cloud tighten into a
sharp wire that pulls stubbornly off the true curve.

1. **Overfit wildness.** Degree-12 filaments whip between noise points into a
   thick, foggy blur.
2. **Test-error U-curve.** Dual photometer tracks systematic miss ($\text{bias}^2$)
   plus blur width ($\text{variance}$).
3. **Bias = sharp wire in the wrong place.** Degree 1 has zero blur, yet
   visibly misses the sine wave everywhere.
4. **Variance = blur width.** Centred on truth on average, wildly disagreed
   run-to-run.
5. **Regularise vs add data.** Penalty $\lambda$ sharpens *off* truth; more
   stars per world sharpens *onto* truth.

**Elsewhere.** Static curve overlays. Gain: tactile trade-off by squeezing
variance blur directly against bias drift.

#### k-nearest neighbours

`k-nearest-neighbours` · live

**Concept & visual.** Two multimodal star crowds (coral and cyan). At $k = 1$,
expanding wavefronts collide and freeze into **crystalline Voronoi walls**; for
any $k \ge 1$, touching or dragging a query point sends out an **expanding
sonar ring** (circle in $L_2$, diamond in $L_1$, square in $L_\infty$) that
halts the instant it touches **$k$ stars**, drawing $k$ light threads back to
mix into the query's core!

**Pull.** Drag any training star to deform Voronoi walls live; drag the sonar
ring's $k$-handle wider/narrower to smooth noisy islands into pearl-white
contested borders.

1. **Wavefront territories ($k = 1$).** First light to arrive claims the ground.
2. **Overfitted outlier islands.** Stray stars carve brittle private cells.
3. **Expanding $k$-sonar.** Watch $k = 15$ threads mix: stray outliers are
   outvoted and split borders glow **pearl white**.
4. **Over-smoothing.** Huge $k$ washes local structure into global majority hue.
5. **Metric shapes the sonar.** Flip $L_2 \to L_1 \to L_\infty$: circular sonar
   snaps into a diamond or square, recruiting different neighbours!

**Elsewhere.** Static Voronoi maps. New: colliding wavefront crystallisation +
metric-shaped $k$-sonar ring.

#### Support vector machines

`support-vector-machines` · live

**Concept & visual.** Structural mechanics in light: a **collimated clear
corridor** wedged as wide as possible between two star crowds. Interior stars
sit completely dark and slack ($\alpha_i = 0$); only the **2–4 rim-lit support
stars** physically brace the corridor's edges!

**Pull.** Pull the corridor edges apart (live SMO solver locks against support
stars), or drag stars to feel inert interior points vs load-bearing pillars.

1. **Widest clear street.** Corridor expands until grazed by boundary stars.
2. **Load-bearing support stars.** Wiggle dark interior stars: nothing moves.
   Nudge one lit support star: the whole street pivots on it.
3. **Soft-margin slack ($C$).** Let the street swallow stray outlier stars
   (glowing inside the margin) to win a much wider, stabler corridor.
4. **Flat corridor fails on core-in-ring.** Revisit the concentric ring.
5. **3D paraboloid lift.** Lift $(x,y) \mapsto (x, y, x^2+y^2)$ onto a glowing
   3D bowl: a flat horizontal light sheet slices cleanly between low core and
   high ring, casting a **circular shadow boundary** on the floor below.

**Elsewhere.** Static margin lines. New: feeling $\alpha_i = 0$ sparsity by
touching slack vs load-bearing stars, plus true shadow projection from the 3D
kernel bowl.

#### Decision trees

`decision-trees` · planned

**Concept & visual.** **Orthogonal stained-glass guillotine shutters** slicing
directly through the 2D star chamber (`x = t₁`, then `y = t₂` inside the right
room, etc.), subdividing a turbulent **white-glare** chamber into an
axis-aligned **Mondrian mosaic** of pure coral and cyan rooms — synchronised
beside a compact binary splitter tree. Impurity is **total unseparated white
flux** (weighted by leaf star count!).

**Pull.** Slash across any glowing white room to cleave it along its best axis
cut, or slide any glass partition and feel total white glare hit its minimum at
the exact CART threshold.

1. **First cleave.** One vertical glass wall splits the room; slide it to quench
   the most white glare.
2. **Impurity = remaining white energy.** Weighted by room population, so big
   mixed rooms demand splits first.
3. **Recursive rooms (20 questions).** Four splits turn chaos into crisp
   axis-aligned tiles; drop a test star to watch it bounce down the splitter
   tree into its room.
4. **Shattered overfitting.** Slice down to 1-star splinters: dim, brittle
   slivers chasing noise.

**Elsewhere.** R2D3's scrolling tree. New: direct stained-glass room cleaving
driven by quenching unseparated white flux.

#### Random forests

`random-forests` · planned

**Concept & visual.** An **amphitheatre ring of 16 miniature tree projectors**
surrounding one central shared canvas! Each mini-projector holds a different
bootstrap star sample and masked axis shutter, casting a jagged boxy beam;
where all 16 beams converge in the centre, **jagged stair-steps cancel into a
smooth curved boundary** with pearl-white uncertainty fringes.

**Pull.** Solo any mini-projector to inspect its shaky boxy world, or pull the
amphitheatre iris open from $1 \to 16$ projectors to watch variance melt away.

1. **One brittle witness.** Solo tree 1: sharp, boxy stair-steps.
2. **Bootstrap diversity.** Cycle trees 1–16: resampled stars shift every wall.
3. **Feature shutters decorrelate errors.** Masking axes forces trees to split
   differently instead of cloning one dominant cut.
4. **Convergence in the arena.** Open all 16 beams together: jagged corners
   average into smooth curves, and split votes glow soft white.

**Elsewhere.** Side-by-side grid plots. New: an amphitheatre of flawed boxy
projectors superposing live into one smooth ensemble image.

---

### Track 5: Deep learning (`violet` & `lime`)

*(Redesigned: eliminates the four duplicate 1D lens pipes! Each architecture
now has an unmistakable spatial form — hinged 2D/1D light-wedges, a chord web
live-sculpting 2D XOR sheets, 3D receptive-field pyramids across floating image
planes, concentric pulsing memory/vault rings, a 100-plate perspective tunnel,
a navigable nebula sky, and a continuous gossamer generator sheet over
discriminator hills.)*

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Universal approximation | Hinged ReLU light-wedges creasing flat ramps into curves & polygonal rings | plain, true | yes |
| Backpropagation | Layered chord web live-bending 2D half-plane light sheets onto XOR | analogue | yes (+ `backprop.html`) |
| Convolutions | Floating parallel image planes linked by 3D $3\times 3$ spotlight pyramids | true, analogue | yes |
| RNNs and LSTMs | Concentric pulsing working-memory ring ($h_t$) & lossless vault ring ($c_t$) | analogue | yes |
| Residuals and normalisation | Deep perspective tunnel of 50–100 plates with central residual trunk beam | analogue | no |
| Autoencoders and VAEs | 2D constellation sky: dark chasms (AE) vs overlapping aurora clouds (VAE) | plain, true | no |
| GANs (planned) | Continuous warped latent sheet $G(z)$ sliding & folding over searchlight hills $D(x)$ | plain | yes |

#### Universal approximation

`universal-approximation` · live

**Concept & visual.** Every ReLU neuron is a **hinged beam-wedge** (dark flat
up to its crease $c_k$, then a linear ramp of light: violet for $+a_k$, lime
quenching for $-a_k$). Stacking wedges **creases flat ramps into any 1D curve
silhouette** — and in step 5, intersecting 6–8 2D ReLU half-plane wedges carves
a **polygonal island of light around the core-inside-a-ring** from `matrices`,
showing directly how ReLUs break the flat-wall limit!

**Pull.** Pull the composite light ribbon onto a target curve silhouette (hinge
creases glide under peaks and bends by gradient descent), or drag individual
hinge knots along the axis.

1. **One neuron = one crease.** Flat zero, one hinge, one straight ramp.
2. **Sum of wedges.** Stack 4 wedges: piecewise-linear ribbon bends at each
   knot.
3. **Creases belong at bends.** Drag knots under peaks and troughs; knots on
   straight stretches are wasted.
4. **Pulling trains the knots.** Pull the ribbon onto a target wave and watch
   creases slide into place.
5. **Breaking the flat-wall curse in 2D.** Arrange 6 ReLU half-plane wedges
   around the cyan core inside the coral ring: their intersection carves a
   closed glowing polygon that cleanly isolates the core!

**Elsewhere.** Nielsen's step-towers. New: ReLU wedges visibly creasing 1D
curves *and* closing around the pilot's inseparable 2D ring.

#### Backpropagation

`backpropagation` · live

**Concept & visual.** Split-linked stage: on the left, a **layered chord web**
(inputs $\to$ hidden neurons $\to$ output, chord glow = $|w_{ij}|$, violet $+$,
lime $-$) where forward pulses ripple right and your pull sends **backward blame
pulses** left; on the right, **each hidden neuron's half-plane sheet of light
moves live on the 2D XOR canvas** as its chords update!

**Pull.** Pull a misclassified XOR corner star toward its target colour (or
pull the output photometer): watch the backward pulse travel left along the
chords, weighting each chord's update by $(\text{forward glow}) \times
(\text{backward blame})$ and **twisting the 2D light sheets into a diagonal
XOR band**!

1. **Forward chords & sheets.** Input fires chords, positioning two random
   half-plane sheets across the four XOR corners.
2. **Loss at a wrong corner.** Case $(1,1)$ glows bright when it should be dark.
3. **Blame echoes back along active chords.** Pull $(1,1)$ dark: blame splits
   backward along outgoing chords, shrunk by $\tanh$'s local slope.
4. **Vanishing vs dead paths.** Add saturated or shut-shutter units (from
   `backprop.html`): backward pulses die before reaching early chords, freezing
   their 2D sheets.
5. **Pulling all four corners folds XOR.** Repeated pulls bend one excitatory
   violet sheet and one inhibitory lime-quenching sheet into a crisp diagonal
   stripe lighting $(0,1)$ and $(1,0)$ while $(0,0)$ and $(1,1)$ go dark.

**Elsewhere.** Static decimal node graphs. New: watching backward pulses along
network chords directly fold 2D feature space into XOR.

#### Convolutions

`convolutions` · live

**Concept & visual.** Three **floating translucent image planes** stacked in
gentle 3D perspective: a $3\times 3$ **dual-colour stencil** glides across the
input plane, projecting a **converging 3D pyramid of 9 rays** into one pixel of
the feature map via a **differential collector** ($I_+ - I_-$: violet $+$, lime
$-$, **true dark $0$ on flat bright interiors**!).

**Pull.** Pull a feature-map pixel brighter over an edge in the input image —
watch the $3\times 3$ stencil apertures morph into that edge's angle! Touch any
deep pixel on Plane 3 to shoot a **3D spotlight cone backward** onto Plane 1
(its receptive field).

1. **Sliding stencil & flat cancellation.** Over a bright square's flat centre,
   $+$ and $-$ holes cancel to **pitch dark**; on its vertical border, one side
   fires sharply.
2. **One stencil everywhere.** Same 9 apertures detect that edge anywhere on
   the canvas.
3. **Pull to learn a kernel.** Pull a diagonal stroke's response brighter on
   Plane 2 and watch the stencil's 9 holes re-weight into a diagonal detector.
4. **Stride & pooling.** Compare stride-2 jumps, **average-pool gathering lens**
   (`true`) and **max-pool winner gate** (`analogue`).
5. **3D receptive-field pyramid.** Touch one pixel on Plane 3: a backward
   pyramid of light illuminates $3\times 3$ on Plane 2 and $9\times 9$ on
   Plane 1.

**Elsewhere.** Flat 2D grid animations. New: 3D spotlight pyramids linking
floating feature planes + kernel learning by pulling a map pixel.

#### RNNs and LSTMs

`rnn-lstm` · live

**Concept & visual.** Centre stage sits a **pulsing circular echo ring** (not a
straight pipe!) that beats once as each word of a sentence (`"The keys on the
old wooden table ... are"`) passes beneath it, leaving a **receding time-ribbon
wake** behind it. Vanilla RNN has **one squashed ring** ($h_t$); LSTM adds a
concentric **inner lossless vault ring ($c_t$)** guarded by three crisp optical
shutters (forget, input, output).

**Pull.** Pull on the final verb agreement (`"are"` vs `"is"`) at beat $T$:
watch your backward pulse orbit backward in time around the ring!

1. **Recurrent echo.** One cell, reused every beat: `"keys"` injects a plural
   violet pulse that orbits the ring beat after beat.
2. **Vanishing echo in a plain ring.** Fifteen filler words pass: each lap
   through $\tanh$ dims the pulse until `"keys"` is forgotten — and your
   backward pull at `"are"` dies after 4 laps back!
3. **Exploding resonance.** Crank loop gain $> 1$: the ring's glow blows out
   exponentially.
4. **The LSTM's inner lossless vault ($c_t$).** `"keys"` enters the inner
   vault via the input shutter; with the forget shutter held open ($f_t \approx
   1$), the violet pulse **orbits 20+ beats completely undimmed**, and your
   backward pull shoots all the way back to beat 1!
5. **Selective shutters.** Watch a period `.` or new subject trigger the forget
   shutter to dump old light and write the new subject cleanly.

**Elsewhere.** colah's circuit boxes. New: concentric pulsing working-ring vs
lossless vault-ring making two-state recurrence immediately intuitive.

#### Residuals and normalisation

`residuals-and-normalisation` · live

**Concept & visual.** A **deep 3D perspective tunnel of 50–100 thin glass
frames** receding into the observatory dark (grouped cleanly into 10 instrumented
milestones), contrasting a **plain cascade** against **auto-gain collars**
(LayerNorm) and a **thick, unbroken central residual trunk beam** running
straight down the spine.

**Pull.** Pull at Frame 100's output photometer and watch both the forward
violet beam down the tunnel and the backward lime pulse returning toward Frame 1.

1. **Depth extinction & blowout.** Through 50 plain frames, $0.9^{50}$ dies into
   darkness halfway down the tunnel; $1.1^{50}$ detonates into glare.
2. **Razor-edge He init.** Only gains right around $\sqrt{2}$ survive ReLU
   depth unaided.
3. **LayerNorm saves forward light — NOT backward stability!** Turn on auto-gain
   collars alone: forward violet reaches Frame 100 steadily, **yet dividing by
   small $\sigma$ forward amplifies backward noise, scrambling the lime return
   pulse!**
4. **The central residual trunk ($x + F(x)$).** Light a continuous central
   highway beam that each frame merely taps and nudges: even when side-frames
   go dark, **your backward pull rides the central trunk cleanly from Frame 100
   to Frame 1**!
5. **Pre-norm transformer spine.** Combine central trunk + auto-gain collars on
   every side-tap: calm, balanced signals both ways across 100 layers.

**Elsewhere.** 3-box ResNet diagrams. New: a 100-frame depth tunnel visually
proving why *both* pre-norm collars and the central trunk are needed.

#### Autoencoders and VAEs

`autoencoders-vae` · live

**Concept & visual.** An **observatory star-atlas**: 64-pixel luminous glyphs
compress onto a **2D night sky**, with a live **telescope reticle** decoding
whichever sky coordinate you point at. A plain autoencoder scatters isolated
**pinpoint stars separated by pitch-black chasms**; a VAE turns each glyph into
a **soft, overlapping aurora cloud** pulled gently inward by a central KL
gravity ring into one seamless navigable sky!

**Pull.** Sweep the telescope reticle across the sky (feeling smooth morphing vs
broken static in dark chasms), or tighten/loosen the KL ring to trade sharp
reconstructions against sky coverage.

1. **Two-coordinate sky.** Shapes self-organise along curves of size and tilt.
2. **Black chasms breed monsters.** Point the telescope into the dark void
   between plain-AE pinpoints: untrained territory decodes to shattered static.
3. **Clouds instead of pinpoints.** VAE encodes each glyph as a soft cloud
   $\mathcal{N}(\mu, \sigma^2)$: neighbouring clouds overlap and co-train the
   gaps.
4. **KL packs the aurora.** Pulling clouds toward $\mathcal{N}(0,I)$ fuses the
   sky into one continuous round glow with no dark chasms.
5. **Smooth interpolation & generation.** Glide across the unit glow to morph
   one shape seamlessly into another.

**Elsewhere.** Scatter plots + thumbnails. New: latent smoothness seen as dark
unexposed chasms fusing into a continuous aurora sky.

#### GANs

`gans` · planned

**Concept & visual.** *(Redesigned so the Generator is a continuous map, not
independent dots!)* Three real star clusters glow in **violet**. Underneath
shines the **Discriminator $D(x)$ as a shifting searchlight topography** (bright
hills where $D$ believes data is real, dark trenches where it spots fakes).
Above, a uniform square of latent noise $z$ projects through the **Generator
$G(z)$ as a continuous, glowing lime gossamer sheet/mesh** stretched across data
space!

**Pull.** Deform the generator's gossamer sheet toward $D$'s bright hills while
$D$'s searchlights counter-adapt — or let $G$ over-step and **watch the entire
continuous sheet fold and bunch into a single blazing crease on one cluster
(mode collapse)**!

1. **Searchlight terrain ($D$).** Bright hills over violet clusters, dark
   valleys over the lime sheet.
2. **Sheet climbs the light ($G$).** Each generator pull slides the continuous
   lime fabric up $D$'s brightness slope.
3. **Adversarial dance.** Where lime covers violet, $D$'s hill flattens.
4. **Equilibrium = pearl-white drape.** When the lime fabric drapes evenly over
   all violet clusters, they mix to **pearl white** and $D$ flattens to
   $\tfrac{1}{2}$ everywhere.
5. **Why mode collapse happens.** With a dark trench between clusters, stretching
   a continuous sheet across the gap drops fabric into $D$'s trap — so the
   entire lime sheet **tears loose and crumples into one blazing knot on a
   single cluster**, leaving the other real clusters abandoned!

**Elsewhere.** GAN Lab heatmaps. New: seeing $G(z)$ as a continuous luminous
fabric explains *mechanically* why generators fold onto single modes.

---

### Track 6: Diffusion models (`magenta` & `green`)

*(Redesigned so all 5 lessons have distinct spatial silhouettes rather than 5
blurry 2D dot clouds — culminating in a 3D time-flow tunnel for DDIM vs DDPM
and a single-spot arrival bullseye for score matching.)*

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Forward noising | Luminous portrait/shapes dissolving + full $t \in [0,1]$ schedule filmstrip | true | yes (shared with home) |
| Score and denoising | Hovering noisy probe casting a downward posterior cone + Tweedie compass | true | yes |
| Reverse sampling | $t \in [1, 0]$ time-flow tunnel: laminar DDIM fibres vs braided DDPM trails | true | yes |
| Guidance | Dual conditional/unconditional fields + score-repulsion lever | true, analogue | no |
| Training objective (planned) | Collector bullseye freezing conflicting noise-arrival arrows into one mean score | true | no |

#### Forward noising

`forward-noising` · live

**Concept & visual.** A recognisable luminous constellation/icon paired with a
**continuous horizontal filmstrip exposure across $t \in [0, 1]$**, so you see
both the live defocusing cloud (GPU Gaussian blur + contracted sample photons
inside waist calipers `( )`) *and* the entire schedule's sharpness history at
once.

**Pull.** Pull the waist calipers `( )` outward to sweep $t$, or bend the
schedule curve between linear and cosine and watch the filmstrip update live.

1. **Small $t$.** Gentle softening and $\sqrt{\bar\alpha_t}$ contraction.
2. **Closed-form jump.** One direct jump matches 1,000 tiny steps.
3. **One universal glow at $t = 1$.** Contraction to the origin + unit blur
   melts every shape into **one round $\mathcal{N}(0,I)$ glow**.
4. **Filmstrip comparison.** Linear washes out the portrait halfway along the
   filmstrip; cosine preserves recognisable features almost to the end.
5. **Reversible photon arcs.** Highlighted photons trace smooth curves between
   clean origin $x_0^{(i)}$ and pure noise $\varepsilon_i$.

**Elsewhere.** Static noise frames. New: live defocus paired with a full
schedule filmstrip exposure.

#### Score and denoising

`score-and-denoising` · live

**Concept & visual.** Hover one interactive noisy photon $x_t$ above the clean
data plane: it casts a **Gaussian spotlight cone of width $\sqrt{1-\bar\alpha_t}$
downward onto the clean data** (`true`), lighting every plausible origin $x_0$
by its posterior $p(x_0 \mid x_t)$ while a **Tweedie compass reticle** marks
their brightness-weighted centre of mass $\mathbb{E}[x_0 \mid x_t]$!

**Pull.** Drag $x_t$ across the sky — especially **into the dark gap halfway
between two data shapes at high noise** — and watch the cone light both shapes
equally, pinning Tweedie's best guess **in empty mid-air between them**!

1. **Uphill score filaments.** Short luminous streaks lean toward higher density.
2. **Blur merges basins.** Raising noise smooths local hills into one inward pull.
3. **Backward posterior cone.** Directly illuminates *which* clean points could
   have jumped to $x_t$.
4. **Tweedie's midpoint trap.** Between two equally lit modes, the MSE-optimal
   guess sits on **no data at all** — explaining blurry single-step denoising!
5. **Noise vector = score vector.** The arrow from Tweedie's centroid back to
   $x_t$ is $\hat\varepsilon$.

**Elsewhere.** Yang Song's vector fields. New: downward Bayes spotlight cone
making Tweedie's formula visually self-evident in one drag.

#### Reverse sampling

`reverse-sampling` · live

**Concept & visual.** A **time-flow tunnel** spanning left ($t = 1$, round
standard-normal glow) to right ($t = 0$, crisp data shapes)! Across the tunnel,
hundreds of photons trace their entire $t: 1 \to 0$ paths as **glowing optical
streamlines**.

**Pull.** Grab a streamline's entry point on the $t = 1$ noise disc and slide
it smoothly across the static; or pull the step-slicer from 50 steps down to 4!

1. **Noise aperture ($t = 1$).** Unstructured round glow on the left.
2. **DDIM = laminar optical fibres.** Zero added noise: smooth, non-crossing
   ODE streamlines focus gracefully from the round disc into crisp shapes on
   the right.
3. **DDPM = braided thermal shimmer.** Fresh noise at each slice jitters every
   path, yet the right-hand landing plate exposes the exact same clean shapes.
4. **4-step collapse.** With only 4 slices, straight chords crash into the dark
   gaps between shapes (Tweedie midpoints!).
5. **Latent-space watersheds.** Drag one DDIM fibre across the $t=1$ disc: its
   right-hand landing glides smoothly along one shape, then **snaps cleanly
   across the dark watershed** onto the next shape!

**Elsewhere.** 2D jiggling-dot GIFs. New: a laminar vs stochastic time-tunnel
making Probability Flow ODEs, SDEs and mode watersheds crystal-clear.

#### Guidance

`guidance` · live

**Concept & visual.** Two data shapes (magenta ring, green cluster) with a
**photon-conserving score-repulsion lever** ($\tilde{s} = (1+w)s(x\mid c) -
w s(x)$): rather than blocking half the photons, conditioning steers *all*
streamlines onto magenta ($w = 0$), and raising $w > 0$ **actively repels light
away from whatever resembles the unprompted green region**.

**Pull.** Pull the magenta landing crowd further away from the green cluster
(raising $w$ from $-1 \to 0 \to 3 \to 8$) until repulsion crushes diversity
into blazing outer-rim knots!

1. **Unprompted ($w = -1$).** Streamlines populate both shapes naturally.
2. **Faithful prompt ($w = 0$).** All light lands evenly around the full
   magenta ring.
3. **Repulsion ($w = 3$).** Side of the ring facing green thins out; far arc
   brightens and sharpens.
4. **Over-guided distortion ($w = 8$).** Streamlines overshoot off the true
   data manifold into **blazing, identical knots** — zero diversity.
5. **Flip prompt.** Steer to green and see symmetric repulsion.

**Elsewhere.** Static CFG grids. New: live score repulsion showing why high CFG
trades diversity for extreme archetypes.

#### Training objective

`training-objective` · planned

**Concept & visual.** Place a **collector bullseye ring** at one noisy spot $x$:
flood random forward jumps from all over the clean data, and **capture only the
photons that happen to land inside the bullseye $x$**, keeping each one's true
origin arrow lit!

**Pull.** Grab the network's single predicted arrow at $x$ and pull it away
from the vector average of captured origin arrows — squared-error glare flares
immediately!

1. **One random jump.** Easy: one point, one arrow back.
2. **Many origins hit the same $x$.** Dozens of different data points jump onto
   the *same* noisy spot $x$, forming a **starburst of conflicting arrows**!
   Their vector centroid is the unique MSE minimiser — **the exact score**.
3. **Why diffusion loss never hits zero.** Even when the network outputs the
   exact centroid arrow, the starburst's spread around its mean leaves an
   **irreducible variance glow**!
4. **Across $t$.** Move the bullseye across noise levels to see tiny, medium
   and global arrow fans.

**Elsewhere.** Equations only. New: visually proving *why* blind noise
regression recovers $\nabla \log p_t$ and why the loss floor is strictly $> 0$.

---

### Track 7: Large language models (`periwinkle` & `amber`)

*(Redesigned around **legible typography**: tokens stay readable words/letters,
attention arcs cleanly across a curved amphitheatre from one active query, RoPE
uses visible clockwork dials instead of broken $\cos^2$ polarisation, and the
transformer block visually contrasts cross-column communication with per-column
computation.)*

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Tokenisation (BPE) | Readable letter-crystals fusing into bright subword tiles under a context spotlight | plain | yes |
| Embeddings | 3D labelled star-dome casting a deceptive 2D shadow wall below | true | no |
| Self-attention | Curved word amphitheatre: 1 active query spotlight + reflected Value tint | true, analogue | yes |
| Multi-head and positional | Clockwork rotary word dials (RoPE) + 3-facet prismatic head arcs | true | yes |
| The transformer block | 4-word vertical residual columns: cross-bridges (Attention) vs vaults (MLP) | analogue | yes |
| Next-token training | Parallel teacher-forcing spotlight waterfall + stops-vs-compute scaling ray | true, plain | no |
| Sampling and decoding | Beam fan, temperature collar, top-$p$ iris + looping/branching text rollout | true | `sampling.html` |
| RLHF | Side-by-side completion arena (shared lamp) + policy tethered by KL filaments | true, plain | no |

#### Tokenisation

`tokenisation-bpe` · planned

**Concept & visual.** A real, readable passage of glowing text where **every
character starts as a 1-photon glass tile**, recurring neighbour pairs shimmer
with **frequency arc-bridges**, and merging a pair **fuses its letters across
the whole passage into single wider, brighter subword crystals** (conserving
total photons!). Overhead shines a **fixed 12-token Context Spotlight**.

**Pull.** Drag two glowing neighbour tiles together to fuse that pair
everywhere, or slide the vocabulary merge rail up and down.

1. **Character shards.** 12-token context spotlight barely covers three words.
2. **Pair-frequency bridges.** `"t"+"h"`, `"i"+"n"`, `"e"+"r"` glow brightest.
3. **Crystallising subwords.** Fuse `"e"+"s"` then `"es"+"t"`: token count
   shrinks, fused tiles glow brighter, and **the same 12-token spotlight now
   illuminates $3\times$ more prose**!
4. **Lossless un-merging.** Deterministic merges mean zero white confusion.
5. **Why LLMs trip on spelling & arithmetic.** Inspect `"strawberry"` and
   `"384912"`: prose fuses into clean word crystals while letters inside
   `"str"·"aw"·"berry"` hide inside opaque chunks and numbers split unevenly!

**Elsewhere.** Flat coloured spans. New: fusing letter-crystals + fixed-token
spotlight showing *both* context compression and subword blindness.

#### Embeddings

`embeddings` · planned

**Concept & visual.** Words float as **labelled 3D star-vanes** inside a dark
dome while an overhead projector casts their **flat 2D shadow** onto a floor
chart below.

**Pull.** Pull a context neighbour's vane brighter under a query word's lamp
(contrastive step turns co-occurring words to face each other).

1. **Words as directions.** Each token is a vane in space.
2. **Cosine neighbours blaze.** Aim from `"cat"`: `"kitten"` and `"dog"` glow.
3. **2D plots lie — trust the light, not the shadow!** On the 2D floor chart,
   an unrelated word projects right beside `"cat"`, yet stays **edge-on dark**
   under `"cat"`'s true high-$d$ beam!
4. **Analogy parallelogram.** Shift the beam by $\text{king} - \text{man} +
   \text{woman}$: `"queen"` blazes.
5. **Contrastive training.** Pull co-occurring pairs brighter and watch
   clusters form.

**Elsewhere.** Embedding Projector. New: exposing 2D UMAP/PCA charts as shadows
beside true cosine illumination.

#### Self-attention

`self-attention` · planned

**Concept & visual.** Words of `"The animal didn't cross the street because it
was tired"` sit around a **semicircular amphitheatre** (so beams arc cleanly
across open space). Only **one active Query word** shines its **fixed-power
lamp** at a time (default `"it"`; click/`Tab` any word to switch), lighting Key
vanes by softmax share and receiving reflected **Value colour** (`"animal"`
periwinkle, `"street"` amber) back into its own halo!

**Pull.** Pull `"animal"`'s or `"street"`'s beam share under `"it"` brighter:
watch rival chords dim and `"it"`'s halo shift colour!

1. **Query–Key alignment.** Select `"it"`: raw alignment tilts toward nouns.
2. **$\sqrt{d_k}$ prevents winner-take-all glare.** Grow $d_k$ unscaled and one
   chord steals $99.9\%$ of the light; $1/\sqrt{d_k}$ restores soft focus.
3. **Fixed-wattage softmax.** Brightening one chord dims the rest.
4. **Value disambiguation.** Swap `"tired"` $\leftrightarrow$ `"wide"`: the arc
   swings from `"animal"` (periwinkle) to `"street"` (amber), re-tinting `"it"`.
5. **Causal horizon.** Slide a dark causal screen across future slots: tokens
   ahead of the active query sit in total shadow.

**Elsewhere.** BertViz line-spaghetti. New: semicircular single-query spotlight
+ reflected Value tint showing coreference with zero clutter.

#### Multi-head attention and position

`multi-head-positional` · planned

**Concept & visual.** Every word slot $m$ along the sentence sits on a
**clockwork rotary dial** turned mechanically by $m\omega$ (RoPE on Lesson 1's
Lamp & Vane — exact $2\pi$-periodic $\cos((n-m)\omega)$ with zero polarisation
needed!), followed by a **3-facet prism** splitting attention into three
parallel multi-head chord fans.

**Pull.** Slide the phrase `"dog bites man"` intact down the sentence rail, or
swap `"dog"` $\leftrightarrow$ `"man"`, and watch the rotary dials and chord
brightnesses!

1. **Order blindness at $\omega = 0$.** `"dog bites man"` and `"man bites dog"`
   cast identical light.
2. **Rotary dials preserve vector length.** Turning mounts encodes position
   purely in angle.
3. **Translation invariance = relative position.** Slide `"dog bites man"` 4
   slots right: every dial turns $+4\omega$, **relative angle $(n-m)\omega$ is
   unchanged**, and the chords lock steady (`true`)! Swap word order and
   relative angle flips sign.
4. **Multi-head prism.** Split into fast-rotating local head (adjacent syntax),
   slow-rotating long-range head (coreference), and delimiter head — three
   non-interfering patterns at once.

**Elsewhere.** Algebraic rotation matrices. New: tactile clockwork word dials
proving visually why RoPE depends only on word distance $n - m$.

#### The transformer block

`transformer-block` · planned

**Concept & visual.** Four words (`"Paris" · "is" · "in" · "___"`) rise up
**four luminous vertical residual columns**, passing through two unmistakably
different architectural zones:
- **Zone 1 (Attention = horizontal bridges *between* columns):** Pre-norm
  collar $\to$ causal cross-beams carry `"Paris"` + `"in"` across into Column 4
  and splice them additively into its stream.
- **Zone 2 (MLP = isolated nonlinear vaults *within* each column):** Pre-norm
  collar $\to$ zero horizontal beams; inside Column 4's private vault, `"Paris"
  + "in"` triggers ReLU/GELU facets to light `"France"` at the top!

**Pull.** Pull Column 4's top prediction toward `"France"` and watch the
backward return pulse trace down Column 4's MLP vault and **jump left across
the causal bridge into Column 1 (`"Paris"`)**!

1. **Unbroken residual columns.** Tokens travel straight up; sublayers only tap
   and add into the columns.
2. **Pre-norm collars.** Stabilise tap brightness entering each zone.
3. **Cross-column communication (Causal Attention).** Column 4 gathers context
   from Columns 1–3.
4. **Additive residual splice.** Context adds onto Column 4 while keeping the
   highway open.
5. **Within-column computation (MLP vault).** Isolated per-token transformation
   turns gathered context into next-token features.

**Elsewhere.** Flowchart boxes. New: visually separating *communication across
tokens* (bridges) from *computation within a token* (vaults) on a real prompt.

#### Next-token training

`next-token-training` · planned

**Concept & visual.** A 5-word training sequence casting **four simultaneous
downward spotlight fans** (teacher forcing at every prefix!), each illuminating
a candidate word column with the **true next word ringed** and scored on the
**stops step-wedge** ($2^{\text{stops}}$ = perplexity), paired in step 4 with a
**log–log compute-vs-stops horizon**.

**Pull.** Pull one position's true word brighter and watch shared weights shift
every other column's fan simultaneously.

1. **Four training examples per 5-word sentence.** Teacher forcing runs all
   prefixes in parallel.
2. **Stops = bits = $\log_2(\text{perplexity})$.** 3 stops dark = torn 8 ways.
3. **Shared-weight tug-of-war.** Pulling all ringed targets brighter drives
   average stops smoothly downward.
4. **Power-law scaling ray.** Across orders of magnitude in compute, achieved
   stops fall along a straight log–log line.

**Elsewhere.** Loss equations. New: teacher-forcing parallelism and perplexity
($2^{\text{stops}}$) seen in one frame.

#### Sampling and decoding

`sampling-and-decoding` · planned

**Concept & visual.** The 12-beam word fan, **temperature focus collar**,
**top-$p$ mechanical iris** (deflecting cut tail photons back into kept central
beams!) and **continuation exposure plate** from `sampling.html` — augmented by
a **multi-token rollout ribbon** at the top so you watch decoding choices build
whole sentences!

**Pull.** Pull word beams (logits), slide the focus collar ($T$), close the
iris blades ($p$), and hold the plate to fire continuations.

1. **Greedy looping.** At $T \to 0$, the rollout ribbon visibly curls into a
   repetitive loop (`"...on the mat on the mat..."`).
2. **Temperature focus.** Cold condenses all 1,400 beam photons onto `"mat"`;
   hot spills light into incoherent tail words (`"moon"`, `"piano"`).
3. **Top-$k$ fixed window.** Cuts outside $k$ words regardless of confidence.
4. **Top-$p$ adaptive iris.** Closes tight when peaked, opens wide when
   uncertain, bending blocked tail light inward to renormalise.
5. **Stochastic continuations.** Fired sample photons stack on the plate to
   match beam brightnesses while generating varied valid sentences above.

**Elsewhere.** Bar-chart sliders. New: physical iris renormalisation + visible
greedy text-looping vs diverse rollout.

#### RLHF

`rlhf` · planned

**Concept & visual.** Stage 1: a **side-by-side completion arena** where two
readable answers share **one fixed-wattage preference spotlight**
($\sigma(r_A - r_B)$, `true`). Stage 2: the policy's spotlight distribution
tethered to the frozen reference distribution by **glowing elastic KL
filaments** (cost in stops).

**Pull.** Pull preferred completions brighter in the arena; then pull the
policy toward high reward and **feel the KL filaments stretch back — or unhook
them to watch instant reward-hacking collapse**!

1. **Pairwise human judgements.** Clicking a winner is fast and consistent
   where absolute scoring isn't.
2. **Bradley–Terry shared lamp.** Reward gap $r_A - r_B$ sets power split
   between A and B (`true`).
3. **Learned reward glow.** Helpful answers light bright across the response
   strip.
4. **Policy pull.** Policy beams shift toward bright reward.
5. **Snap the KL tether $\to$ reward hacking!** Set $\beta \to 0$: all policy
   light collapses into **one sycophantic/degenerate blazing spike** that games
   the reward proxy; restoring the KL tether preserves natural diversity.

**Elsewhere.** 3-box RLHF diagrams. New: Bradley–Terry as shared lamp wattage
and reward hacking seen by snapping a physical KL tether.

---

### Track 8: Optimisation and search (`mint` & `magenta`)

*(Four black-box paradigms, four distinct visual worlds — fog-of-war expedition
lanterns, generational beam-splicing constellations, choreographed comet flocks,
and cooling Boltzmann magma basins. Every evaluation spends from a conserved
probe pool and illuminates local contour rings so even low ground is visibly
revealed.)*

| Lesson | Conceptual visual form | Tag | Sketch |
| --- | --- | --- | --- |
| Landscapes and local search | 30-lantern fog-of-war expedition on dark peaks | analogue | yes |
| Genetic algorithms | Generational rings with coordinate beam-splicing (crossover) & lineage mixing | plain | yes |
| Particle swarms | 24-comet flock with velocity wakes, personal-ember threads & global beacon | plain | no |
| Simulated annealing | Thermal bath over deep/shallow wells settling into Boltzmann glow $\propto e^{-E/T}$ | true | yes |

#### Landscapes and local search

`landscapes-and-local-search` · planned

**Concept & visual.** Pitch-dark mountain range: you have **no gradient**, only
a **30-lantern budget**. Every evaluation drops a permanent lantern revealing
only a small circle of local contour rings around itself.

**Pull.** Drop your own 30 lanterns in the dark to hunt the global summit
head-to-head against the algorithms!

1. **Fog of war.** One lantern reveals local rings and height — nothing beyond.
2. **Random scatter.** Broad, thin lantern coverage; misses narrow summits.
3. **Greedy hill-climb chain.** Tight string of lanterns marches briskly up the
   nearest foothill and gets stranded.
4. **Multi-start chains.** Five 6-lantern climbs from random drops; one catches
   the true summit's flank.
5. **Beat the budget.** Race your 30 hand-placed lanterns on a fresh seeded
   range.

**Elsewhere.** Fully lit contour maps. New: genuine fog-of-war where every
function call spends conserved light.

#### Genetic algorithms

`genetic-algorithm` · planned

**Concept & visual.** Discrete generations on a dark multi-peak map, seeded in
two founder hues (mint and magenta): unfit lanterns **extinguish and recycle
their photons** into fit parents; **crossover shoots an $x$-beam from Parent A
and a $y$-beam from Parent B to spark a child at their intersection** (leaping
cleanly across dark valleys between two ridge peaks!), and mutation adds a
spark halo!

**Pull.** Pull selection pressure or mutation caliper width `( )` to balance
valley-leaping crossover against premature clone collapse.

1. **Founder scatter.** Mint and magenta probes across the dark map.
2. **Selection by photon recycling.** Dim probes return light to bright winners.
3. **Crossover leaps dark chasms.** Parent on $(x^*, y_0)$ and parent on
   $(x_0, y^*)$ cross beams onto **$(x^*, y^*)$ — landing straight on the
   distant global summit across an unlit valley**!
4. **Mutation spark halo.** Local random exploration around children.
5. **Clone collapse.** Zero mutation + harsh selection fuses all probes into
   **one blazing white knot** (merged lineage, zero diversity) stuck on a local
   hill.

**Elsewhere.** Bitstring tables. New: coordinate beam-crossing showing
*geometrically* how crossover leaps valleys that hill-climbers cannot cross.

#### Particle swarms

`particle-swarm` · planned

**Concept & visual.** Continuous-time flock: **24 comet probes** skimming across
a dark basin with long-exposure **velocity wakes**, each tethered by a faint
filament to its **personal-best ember** and drawn toward the **global-best
lighthouse beacon**.

**Pull.** Drag the global beacon or tune inertia wake vs social tether to shift
between wide sweeping orbits and tight swarm implosion.

1. **Inertia wakes.** Comets overshoot dips and sweep across ridges.
2. **Personal-memory tether.** Each comet arcs back toward its own best well.
3. **Global lighthouse.** Deepest well found by anyone pulls the whole flock.
4. **Premature implosion vs endless orbit.** Too social collapses onto the
   first shallow dip; too inertial orbits without landing.

**Elsewhere.** Standard PSO dots. Value: fog-of-war discovery + visible memory
tethers and velocity wakes.

#### Simulated annealing

`simulated-annealing` · planned

**Concept & visual.** A cross-section + top-down canyon with **shallow local
traps and one deep narrow well**, immersed in a thermal walker cloud whose
long-exposure plate converges at temperature $T$ to the exact **Boltzmann glow
$p(x) \propto \exp(-E(x)/T)$** (`true`), controlled by **thermal waist calipers
`( )`**.

**Pull.** Squeeze the thermal calipers **slowly** (annealing) vs **yank them
shut** (quenching) and watch where the conserved light ends up!

1. **Thermal barrier hopping.** High $T$ lets walkers climb *out* of shallow
   traps.
2. **Hot uniform blanket.** High $T$ spreads exposure across peaks and wells
   alike.
3. **Exact Boltzmann glow.** Moderate $T$ lights deeper wells exponentially
   brighter ($E/T$ in stops, `true`).
4. **Slow anneal vs quench.** Slow squeeze drains light out of shallow traps
   into the single deepest canyon; **abrupt quench freezes light trapped inside
   false local wells**!

**Elsewhere.** 1D hopping ball. New: thermal quenching vs slow annealing seen as
a conserved Boltzmann exposure focusing or freezing in traps.

---

## 5. Order of work

Each phase is judged visually before the next begins.

1. ~~**Record.**~~ Plan, decision log, and supersession note on
   [world-vision.md](world-vision.md). Done 2026-12-05.
2. **Engine HDR fix & shared optics kit (`src/features/field/optics/`).**
   Linear `HalfFloatType` stage accumulation + max-norm tone map + 2-mip glare
   skirt; 65% pool borrow cap; foreground resting bokeh quads; mist ribbons,
   2D surfaces (live, long-exposure, GPU blur, signed quenching), sculpted
   waterline reliefs, `fwidth` SDF hairlines/reticles/calipers; `usePull`;
   collapsed empty right HUD columns + portrait layout. Verified on re-hosted
   `matrices`, `backprop`, and `sampling`.
3. **The pilot (`matrices-as-transformations`).** All 6 observations on the
   $2\times 2$-on-3D-rail + 2D screen + 1D shadow strip design. Judge on
   laptop, 360 px phone, CVD check and Projector Mode, then lock the grammar.
4. **Home and atlas.** Defocused foreground bokeh + deep-field track clouds at
   rest; entering a lesson focuses its world. Remove home's legacy 2D canvas.
5. **Tracks, in order:**
   1. **Linear algebra** (vanes, wavefronts, rail lenses, cavity, plaid slides)
   2. **Calculus** (grazing tangent laser, waterline terrain, DAG circuit,
      caustic window, parabolic headlight, grid-stretching basin)
   3. **Probability** (wave-glass shaper, laminar sieve, custom-lamp waterfall,
      splitter tree + step-wedge, series-slit MLE sky)
   4. **Deep learning** (ReLU wedges, XOR chord+sheet web, 3D conv pyramids,
      concentric RNN/LSTM rings, 100-frame residual tunnel, VAE aurora sky, GAN
      gossamer sheet)
   5. **Classical machine learning** (quadratic springs + penumbra, 30-world
      bundle, Voronoi waves + $k$-sonar, support-star street + bowl,
      stained-glass tree shutters, 16-tree amphitheatre)
   6. **Diffusion** (schedule filmstrip, posterior cone + Tweedie compass,
      $t \in [1,0]$ flow tunnel, repulsion lever, score-arrival bullseye)
   7. **Large language models** (fusing BPE crystals, 3D star-dome + shadow,
      amphitheatre attention, clockwork RoPE dials, bridges-vs-vaults block,
      teacher-forcing waterfall, top-$p$ iris + rollout, RLHF arena + KL tether)
   8. **Optimisation and search** (30-lantern fog-of-war, beam-splicing GA,
      comet flock, Boltzmann annealing wells)
6. **Merge `redesign/night-observatory`** when converted lessons pass the
   visual bar and `npm run budget`.

## 6. How each lesson gets built & judged

1. **Spec (`docs/lessons/<slug>.md`, by the lead).** Concept statement, why this
   spatial form fits the algorithm (and looks unlike sibling lessons), exact
   maths & bounds, palette/CVD contrast, per-observation default state, `usePull`
   solver & handles, challenge predicate, live notes, honesty tag, 5-second
   silent-clip test, desktop (`75vw`) vs phone (`360 px`) layout.
2. **Standalone sketch (`sketches/light/<slug>.html`, by Sonnet)** for lessons
   marked "Sketch" (~24 prototypes covering every distinct visual form).
3. **Visual & conceptual review (by the lead).** Checked in desktop, 360 px
   phone, CVD simulation and Projector Mode:
   - *Conceptual fit:* Does the visual show *how the algorithm actually works*
     rather than hiding behind an indirect optical trick?
   - *Distinct silhouette:* Could a thumbnail of this lesson be confused with
     any other lesson on the site? (If yes, redesign!)
   - *No legend:* Can an unbriefed viewer state what changed from a 5-second
     captionless clip?
   At most two fix rounds before rethinking the spec.
4. **Port & verify.** Pure `model.ts` + solver + Vitest, `form.ts` on
   `OpticalForm`, `Scene.tsx` on `HudSceneLayout`, observation-log copy, HUD
   KaTeX equation, codex honesty tags, `eslint`, `npm run budget`, keyboard &
   reduced-motion checks.
5. **Device sign-off (by you),** per track, on a real phone and projector.

## 7. Open questions

1. **When to merge `redesign/night-observatory`:** Merge after phase 4 (with
   unconverted lessons keeping their current SVG/canvas figures inside the
   Night Observatory shell), or hold until all 30 live lessons are converted?
2. **The atlas view:** Keep the eight defocused track clouds with each lesson a
   focused star-knot inside its cloud, or reveal each lesson's miniature
   signature silhouette on hover?
