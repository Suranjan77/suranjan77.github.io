# Calculus: The Observatory (C1 to C6)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. Every chapter depends only on K0.

## The world

Clockwork and wind. Derivatives live in things that move: a light that leans
and stretches with its speed, rings that turn rings, embers on a slope.
**Dusk:** the kit sky's night. **Arrival:** lime, linear RGB
`(0.62, 0.73, 0.06)`. Things in motion are warm white `(1, 0.87, 0.62)`
(the spark's own colour); what the lesson finds is lime. Kit glow defaults;
65,536 motes on a laptop, 36,864 on a phone, unless a card says otherwise.

---

## C1 `derivatives`: The stretch

- **File:** `calculus/derivatives.html`. **Tag:** exact (the stretch is a
  design mapping; the lean and the lower trail are exact).
- **Idea:** a light rides a hill at a steady sideways pace. Its lean is the
  slope. Below, a second light rises and falls with the first one's climb,
  and its trail draws the derivative.
- **Maths:** `f(x) = 0.5 sin(2.2x) + 0.25x^2 - 0.15|x - 0.7|` on
  [-1.5, 1.5]; `f'(x) = 1.1 cos(2.2x) + 0.5x - 0.15 sign(x - 0.7)` (undefined
  at 0.7: the lean snaps there). Upper light at `(x, f(x) + 0.35)`; lower
  light at `(x, -0.55 + 0.25 f'(x))`.
- **Layout:** the hill as a ribbon of 40,000 motes along `f`, faint lime; the
  upper trail traced brighter where the light has passed; the lower trail of
  20,000 motes revealed as the light passes. A thin baseline at `f' = 0`.
  Remaining motes are dust drifting in the wind.
- **The spark:** the upper light, on a horizontal track (`axis: 'x'`),
  `x = -1.5 + 3p`. The spark's streak is rotated to the tangent angle
  `atan(f'(x))`; its stretch is `0.4 sqrt(1 + f'^2) |dx/dt|` capped. Space
  plays through at a steady 0.3 units per second (the constant sideways pace).
- **Beats:** at turning points (`|f'| < 0.05`) the lean goes flat and the
  lower light crosses the baseline: hold 0.6 s with a small pulse on both.
  At `x = 0.7` the lean snaps and the lower trail jumps (a gap in the lower
  trail, drawn as a break).
- **Captions:**
  - start: "A light rides a hill."
  - first move: "Its lean is the slope of the hill under it."
  - turning point: "At the top it moves only sideways. The slope is zero."
  - at the kink: "At a kink the lean snaps. There is no single slope here."
  - lower trail over half drawn: "Below, a second light rises and falls with the first one's climb. Its trail is the derivative."
- **Codex:** "At unit sideways speed, a point on `y = f(x)` climbs at
  `f'(x)`. The derivative is the climb rate, drawn as its own curve. Tag:
  exact."
- **Acceptance** (`--p=0.1,0.286,0.74,1`): the lean visibly differs between
  frames; at `0.286` (`x = -0.643`, a turning point: `f'` crosses zero there
  and at `x = 0.823`, `p = 0.774`) the spark is level and the lower light sits
  on the baseline; the lower trail is drawn up to the spark; at `0.74`
  (just past the kink at `x = 0.7`, `p = 0.733`) the lower trail shows the
  break, where `f'` jumps from 0.53 to 0.23.
- **Out of scope:** second derivatives, limits, tangent-line constructions.

---

## C2 `gradients`: Embers on the mountain

- **File:** `calculus/gradients.html`. **Tag:** exact (the slope shading is
  a design choice, said in the codex).
- **Idea:** a mountain of light drawn by its shorelines. Let go of the embers
  and each runs downhill by the steepest way, crossing every shoreline at a
  right angle.
- **Maths:** `G(x; c, sigma) = exp(-|x - c|^2 / (2 sigma^2))`;
  `f(x) = -1.0 G((-0.5, -0.3), 0.45) - 0.7 G((0.6, 0.4), 0.35) + 0.6 G((0.1, 0.6), 0.3) + 0.15 |x|^2`
  on [-1.6, 1.6] × [-1, 1]. Gradient analytic. Embers follow gradient flow
  `dx/dtau = -grad f`, solved into a kit atlas (Heun, `driftGLSL` is
  `-grad f`, 48 slices evenly spaced in `tau` from 0 to 4, 3 sub-steps).
- **Layout:** full-screen shader: shorelines are bright thin bands where
  `fract(f / 0.1)` is near 0, lime-tinted; slope shading `0.5 + 0.8 (grad f · u) / max|grad f|`
  with `u = (cos 200°, sin 200°)`, very dim. Embers: 65,536 from a uniform
  scatter over the domain, warm, defocused before release, in focus after.
- **The spark:** flow time (vertical track), `tau = 4p`. Hover (once
  `p > 0.3`): threads of the ~200 embers that started within 0.1 of the
  pointer (kit threads).
- **Beats:** at `p = 0` the embers hang still and defocused; anticipation as
  they sharpen; the release as they stream; hold as they pool in the valleys.
- **Captions:**
  - start: "A mountain of light, drawn by its shorelines."
  - until moved: "Let go of the embers."
  - `0.1 < p < 0.6`: "Each one runs downhill by the steepest way."
  - hovering: "Every path crosses the shorelines at right angles. The gradient points straight uphill, across the contour."
  - `p > 0.9`: "They gather in the valleys. Not all of them in the deepest."
- **Codex:** "The gradient `grad f` points uphill, as steeply as possible,
  and at right angles to the contour. The slope in any direction `u` is
  `grad f · u` (the shading paints exactly this; real lighting is only
  close to it). Tag: exact."
- **Acceptance** (`--p=0,0.15,0.5,1`): `0` scattered still embers; `0.15`
  visible streaming; `1` embers pooled in two or three valleys; shorelines
  visible throughout.
- **Out of scope:** step sizes, optimisers (that is C6), 3D terrain.

---

## C3 `chain-rule-computational-graphs`: The orrery

- **File:** `calculus/chain-rule-computational-graphs.html`. **Tag:** exact.
- **Idea:** nested rings, each turned by the one outside it through a
  coupling whose ratio changes as it turns. The innermost ring answers a turn
  of the outer one with the product of every ratio on the way; where one
  coupling goes slack, nothing reaches the centre.
- **Maths:** outer angle `t1`; `t2 = g1(t1) = t1 + 0.35 sin t1`
  (ratio `1 + 0.35 cos t1`); `t3 = g2(t2) = 1.5 t2` (ratio 1.5);
  `t4 = g3(t3) = t3 - 0.5 sin(2 t3)` (ratio `1 - cos 2t3`, zero at multiples
  of π: the slack spot). `dt4/dt1 = g3'(t3) g2'(t2) g1'(t1)`.
- **Layout:** four concentric rings of motes (radii 0.95, 0.72, 0.5, 0.28),
  each with tick marks and one bright marker star at its angle. Between
  rings, the coupling is a band of light whose brightness is its local
  ratio (dark when slack). Gear teeth are drawn as ticks only; the rings
  turn exactly by `g`. Total motes 65,536 with the remainder as orrery dust.
- **The spark:** the outer ring's marker, dragged around the circle
  (angle from the pointer); `t1 = 4 pi p` for `set(p)` and the keyboard.
  `B` (or tapping the centre) sends a back-pull: a pulse of light starts at
  the inner ring with brightness 1 and travels outward, multiplied by each
  coupling's ratio as it crosses it, arriving at the outer ring with
  brightness `dt4/dt1`.
- **Beats:** turning steadily, the inner ring speeds and slows; at the slack
  spot it stalls while the outer still turns: hold 1 s with the slack band
  dark.
- **Captions:**
  - start: "Turn the outer ring."
  - turning: "Each ring turns the next by its own ratio, and the ratio changes as it turns."
  - after 2 turns: "The centre answers with the product of every ratio on the way."
  - slack: "Here one coupling has gone slack. However hard you turn, nothing reaches the centre. A zero anywhere is a zero for all."
  - after `B`: "Pull from the centre instead, and the same ratios carry the pull outward. That is backpropagation."
- **Codex:** "If `y = g3(g2(g1(x)))`, then
  `dy/dx = g3'(g2(g1(x))) g2'(g1(x)) g1'(x)`: local rates multiply. The
  backward pass multiplies the same local rates, in the other order. Tag:
  exact."
- **Acceptance** (`--p=0,0.25,0.5`): rings at visibly different angles; at
  `p = 0.5` (`t1 = 2π`, `t3 = 3π`) the inner coupling is dark (slack).
- **Out of scope:** graphs with branches, numeric readouts.

---

## C4 `jacobians`: The pool floor

- **File:** `calculus/jacobians.html`. **Tag:** exact (paraxial optics).
- **Idea:** sunlight through a rippled pool falls on its floor. Where the
  surface bends light together, the floor blazes in lines: where the map
  from surface to floor folds over.
- **Maths:** surface height
  `h(u, t) = sum_j A_j cos(k_j d_j · u - w_j t + phi_j) + stone(u, t)`, with
  waves `(A, k, direction, w)`: `(0.020, 6, 20°, 1.1)`, `(0.014, 8.5, 75°, 1.4)`,
  `(0.010, 11, 140°, 1.7)`, `(0.008, 14, 200°, 2.0)`, `(0.012, 5, 290°, 0.9)`,
  phases from `mulberry(4)`. A dropped stone at `s`, time since `tau`:
  `stone = 0.03 exp(-tau) exp(-|u - s|^2 / 0.18) cos(12|u - s| - 8 tau)`.
  Each ray from surface point `u` lands at `x = u - D grad h(u, t)`,
  `D = 0.7`. Floor brightness is the density of landed rays,
  `sum over preimages 1 / |det J|`, `J = I - D Hess h`; additive motes give
  it directly. If no caustic lines appear, scale all `A_j` by one common
  factor until they do, and report the factor.
- **Layout:** 65,536 rays (motes) on a uniform grid over a square a little
  larger than the screen, each landing at `x`, small and in focus, pale
  sunlight `(1, 0.92, 0.7)` tinted toward lime where density is high; floor
  tiles faint underneath (a dim grid of 0.25 spacing).
- **The spark:** a free 2D pointer; a click or tap drops a stone there. The
  vertical-track keyboard and `set(p)` control the ripple's age instead:
  `set(p)` drops a stone at the centre and sets `tau = 3p`.
- **Beats:** the net of lines wobbles on its own; the stone sends a ring of
  bright caustics outward; hold as it fades.
- **Captions:**
  - start: "Sunlight through a rippled pool."
  - after 3 s: "Where the surface bends light together, the floor blazes."
  - after 8 s: "Those lines are where the map from surface to floor folds over: where its Jacobian determinant is zero."
  - first stone: "Drop a stone."
- **Codex:** "Each point of the surface sends its light to `x(u)`. A small
  patch of area `dA` lands on area `|det J| dA`, so the light's brightness is
  `1 / |det J|`, and where `det J = 0` it piles into caustic lines. The same
  map read backwards bends starlight round a galaxy. Tag: exact (small
  angles)."
- **Acceptance** (`--p=0,0.3` and `--query=still`): visible bright caustic
  lines; at `0.3` a ring disturbance at the centre.
- **Out of scope:** refraction beyond small angles, colour dispersion, 3D.

---

## C5 `taylor-and-curvature`: Where the model lies

- **File:** `calculus/taylor-and-curvature.html`. **Tag:** exact.
- **Idea:** stand anywhere on a surface; up close it looks like a bowl, its
  Taylor model. The light shows where the bowl tells the truth. Newton's step
  jumps to the bowl's bottom, which is right if you were close and wrong if
  the bowl was lying.
- **Maths:** `f(x, y) = 0.6x^2 + 0.4y^2 + 0.35 sin(3x) cos(2y)`; gradient
  `g` and Hessian `H` analytic. Model at `x0`:
  `q(d) = f(x0) + g · d + d^T H d / 2`. Agreement at a point `x`:
  `exp(-|f(x) - q(x - x0)| / 0.02)`. Newton's step
  `d* = -H^-1 g` (if `H` is not positive definite the step goes to a saddle
  or a top; draw it anyway, in a cooler colour, and say so).
- **Layout:** 65,536 motes on a jittered grid over [-1.6, 1.6] × [-1, 1],
  brightness = agreement, lime where it holds, dark where it lies; the true
  surface's contours faint under it (every 0.1); the bowl's own contour
  ellipses (where `H` is positive definite) in thin warm light around the
  spark; Newton's target as a small second spark.
- **The spark:** `x0`, free 2D. `N`, Enter, or a double tap takes Newton's
  step: the spark springs to `x0 + d*`. `set(p)`: `x0 = (-1.2 + 2.4p, 0.5)`.
- **Beats:** moving reveals the lit region swelling near minima and shrinking
  on wiggly ground; a step from far lands in the dark: hold there.
- **Captions:**
  - start: "Stand anywhere on the surface."
  - first move: "Up close, every smooth surface looks like a bowl: its Taylor model."
  - after 4 s: "The light shows where the bowl tells the truth."
  - after a step: "Newton's step jumps to the bottom of the bowl."
  - step lands where agreement at the landing is under 0.2: "Too far, and it lands where the bowl was lying."
- **Codex:** "Near `x0`, `f(x0 + d) ≈ f + g·d + d^T H d / 2`, with an error
  that shrinks like `|d|^3`. Newton's method jumps to the model's minimum,
  `-H^-1 g`: superb near a minimum, reckless far from one. Tag: exact."
- **Acceptance** (`--p=0.1,0.5,0.9`): a lit region around the spark in each,
  of visibly different size; the Newton target visible.
- **Out of scope:** trust-region algorithms, line search, 3D surfaces.

---

## C6 `gradient-descent-optimisers`: A hundred thousand embers (flagship)

- **File:** `calculus/gradient-descent-optimisers.html`. **Tag:** exact.
- **Idea:** a cloud of embers released on a mountain. The plain ones
  zig-zag across a ravine; the heavy ones glide down its floor; the third
  kind walks each direction at its own pace. Pull the step size up until the
  cloud leaps out of the valley.
- **Maths:** live GPU simulation (mode C: two RGBA32F ping-pong state
  textures, position and velocity or Adam moments; a third if needed).
  Landscapes (tap the sky or `L` to swap):
  1. ravine `f = 0.5 (x^2 + 20 y^2)` on [-2, 2] × [-0.8, 0.8];
  2. Rosenbrock `f = (1 - x)^2 + 5 (y - x^2)^2` on [-2, 2] × [-1, 3].
  Each ember is one of three methods by `id % 3`:
  - gradient descent `x -= eta g` (colour: pale blue-white);
  - heavy ball `v = 0.9 v - eta g; x += v` (amber);
  - Adam `m = 0.9 m + 0.1 g`, `s = 0.999 s + 0.001 g^2`, bias-corrected,
    `x -= eta m̂ / (sqrt(ŝ) + 1e-8)` (lime).
  Gusts (`G` toggles): `g` becomes `grad f + 0.6 |grad f| z`, `z` a fresh
  Gaussian pair per ember per step (mini-batch noise). Four steps per frame.
  Embers that leave the domain by more than 3× are respawned only on the
  next release.
- **Layout:** the landscape as contour shorelines (as in C2); embers 65,536
  (32,768 on a phone) with trails: a persistence target the size of the
  screen, faded by 0.92 a frame, into which embers are drawn before the
  composite (smoke trails). Start region: an arc on the upper slope
  (ravine: `x` in [-1.9, -1.5], `y` in [-0.7, 0.7]; Rosenbrock: around
  `(-1.5, 2.5)` radius 0.3).
- **The spark:** the step size, `eta = 10^(-3 + 2.5 p)` (vertical track).
  Releasing the spark, or Space, re-releases the cloud from the start region.
  `set(p)` sets `eta` and re-releases; the self-check waits 3 s.
- **Beats:** the release is the moment: the whole cloud streams; within a
  second the three colours separate into three behaviours. Hold. At high
  `eta` the blue embers explode out of the ravine first, then amber; lime
  stays bounded.
- **Captions:**
  - start: "A hundred thousand embers on a mountain."
  - until released: "Let them fall."
  - after 2 s: "The plain ones zig-zag across the ravine. The heavy ones carry speed and glide down its floor."
  - after 6 s: "The third kind measures each direction's steepness and walks each at its own pace: Adam."
  - divergence (over 30% of plain embers outside the domain): "Too large a step, and they leap clean out of the valley."
  - gusts on: "Measure the slope from a handful of data, and the wind gusts: the noise of mini-batches."
- **Codex:** "Gradient descent steps against the slope. In a ravine it
  overshoots across the steep walls and creeps along the floor; it diverges
  once `eta > 2 / L` (here `L = 20`). Momentum averages the zig-zag away;
  Adam divides each direction's step by its typical size. Tag: exact."
- **Acceptance** (`--p=0.4,0.75,0.95` and `--p=0.6 --query=land=2`):
  `0.4` slow orderly streams; `0.75` clear zig-zag in blue with smooth amber;
  `0.95` blue embers outside the valley; the Rosenbrock frame shows embers
  in the curved valley.
- **Out of scope:** other optimisers (RMSprop, Nesterov), learning-rate
  schedules, loss curves.
