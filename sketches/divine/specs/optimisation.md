# Optimisation and search: The Fireflies' Mountain (O1 to O4)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. Every chapter depends only on K0.

## The world

A mountain range in the dark, seen from above. Nothing is visible until it
has been probed: search is spending light. **Dusk:** the kit sky's night,
deeper (the sky is mostly hidden by the range). **Arrival:** green, linear
RGB `(0.20, 0.75, 0.36)`, except in the forge (O4), where blackbody colour
owns the light. Fireflies and lanterns are warm `(1, 0.8, 0.45)`.

**The shared range** (every chapter copies this function exactly):

```
E(x, y) = 0.3 (x^2 + y^2) - sum_{j=1..12} A_j exp(-|p - c_j|^2 / (2 s_j^2))
```

on [-1, 1]², with `c_j` uniform in [-0.85, 0.85]², `A_j` uniform in
[0.3, 1.0], `s_j` uniform in [0.08, 0.25], drawn in that order (`c_j.x`,
`c_j.y`, `A_j`, `s_j` for `j = 1..12`) from `mulberry(155)`. Lower is better.
Compute the global minimum by brute force on a 1024² grid at load; report its
location in the report. Hidden terrain is drawn, where revealed, as a
relief: brightness `0.15 + 0.85 (Emax - E) / (Emax - Emin)` and contour
lines every 0.1.

Unless a card says otherwise: kit glow defaults, 65,536 motes on a laptop,
36,864 on a phone; the range fills a square of side `0.9 min(W, H)` centred.

---

## O1 `landscapes-and-local-search`: Fog of war

- **File:** `optimisation/landscapes-and-local-search.html`. **Tag:** exact.
- **Idea:** a range in the dark and sixty lanterns. Each lantern shows the
  height of one spot. The reader searches first; then three searchers replay
  with the same sixty.
- **Maths:** a lantern at `x` reveals the relief inside radius 0.07 (soft
  edge) and burns with brightness by depth. Searchers, each with 60
  evaluations, seeded from `mulberry(60)`:
  - random search: 60 uniform points;
  - hill climbing: start uniform; propose `x + N(0, 0.08^2 I)` clipped to
    the square; move if better; 60 proposals;
  - restarts: four hill climbs of 15 proposals from fresh uniform starts.
- **Layout:** the range hidden; lanterns as bright motes with a halo; each
  searcher's lanterns in its own tint (random: white, hill: green, restarts:
  gold) with trails joining successive accepted moves. Motes: the hidden
  relief is drawn by 65,536 motes on a jittered grid, each visible only
  within revealed areas.
- **The spark:** a free 2D pointer; a click or tap throws a lantern there
  (60 in all; a counter of 60 small lights along the bottom edge goes out
  one by one). After the 60th, the replay runs: 60 evaluations each over 12 s,
  all three at once. Then the whole range fades in (4 s) and each player's
  best lantern pulses, with the global minimum marked. `set(p)`: the reader's
  60 lanterns come from `mulberry(61)` (uniform), and `p` scrubs the replay
  (`p = 1` is the full reveal).
- **Beats:** the last lantern is the moment (the counter's last light). Hold
  on the reveal.
- **Captions:**
  - start: "A mountain range, in the dark. You have sixty lanterns."
  - first throw: "Each lantern shows the height of one spot. Find the lowest valley."
  - after the 60th: "Now watch three searchers with the same sixty."
  - replay: "One wanders at random, one climbs down from a single start, one climbs down from several."
  - reveal: "The dark was the hard part. Every search is a way of spending light."
- **Codex:** "Local search moves to a better neighbour while it can. It finds
  the bottom of the valley it starts in, not the lowest valley; restarts buy
  several chances. With a fixed budget, every method is a trade between
  exploring and exploiting. Tag: exact."
- **Acceptance** (`--p=0.3,0.7,1`): three searchers' lanterns visible in
  their tints, more at higher `p`; `1` shows the full relief and the marked
  minimum.
- **Out of scope:** scoring tables, more than three algorithms.

---

## O2 `genetic-algorithm`: Plankton

- **File:** `optimisation/genetic-algorithm.html`. **Tag:** exact.
- **Idea:** a sea of drifting lights, each a guess at where the valley is.
  Brighter guesses have more children; children mix their parents. One family
  can take the whole sea, right or wrong. Turn up mutation and colour returns.
- **Maths:** population 4,096 of 2D genomes on the range; fitness `-E`.
  Each generation: tournament selection of size 3 for each parent; child
  `= a p1 + (1 - a) p2`, `a` uniform in [0, 1] per child; mutation
  `+ N(0, sigma_m^2 I)`, clipped. Ancestry: each founder `f` (24 founders,
  hues evenly round the colour wheel at saturation 0.8) carries a 24-vector
  with a 1 in place `f`; a child's vector is the average of its parents'.
  A light's colour is `sum_f share_f colour_f`. One generation each 0.4 s.
  Initial genomes uniform from `mulberry(24)`.
- **Layout:** the relief faint under the sea (shown in full: this world's
  creatures can see); each individual is a cluster of 16 motes (65,536 in
  all) with a slow drift, brightness by fitness rank.
- **The spark:** mutation, `sigma_m = 0.002 * 10^(2p)` (vertical track).
  Space restarts from fresh founders. `set(p)` sets `sigma_m` and restarts,
  and the self-check waits 6 s (15 generations).
- **Beats:** within about 20 generations one hue sweeps the sea (premature
  convergence) when mutation is low; hold. Raising mutation brings mixed
  colour back at the edges.
- **Captions:**
  - start: "A sea of drifting lights, each a guess at where the valley is."
  - after 2 s: "The brighter guesses have more children. Children mix their parents."
  - one founder over 90% of all shares: "One family has taken the whole sea. The others' ideas are gone, right or wrong."
  - mutation raised past `p = 0.6`: "Turn up mutation, and new colours return."
- **Codex:** "A genetic algorithm keeps a population, selects the fitter,
  recombines and mutates. Selection alone collapses diversity; mutation
  restores it at a cost in precision. Tag: exact."
- **Acceptance** (`--p=0.1,0.9`): at `0.1` the sea is dominated by one hue
  clustered in one valley; at `0.9` many hues spread over several valleys.
- **Out of scope:** bit-string genomes, multi-objective search.

---

## O3 `particle-swarm`: Murmuration

- **File:** `optimisation/particle-swarm.html`. **Tag:** exact.
- **Idea:** thirty thousand fireflies, each remembering the lowest place it
  has seen, steering between its own memory and its neighbours'. Trust the
  crowd too much and they all pile into the first good valley.
- **Maths:** 32,768 particles; `v = w v + c1 r1 (pbest - x) + c2 r2 (lbest - x)`,
  `x += v`, with `w = 0.72`, `c1 = 1.49`, `r1, r2` uniform per component per
  step; `lbest` the best `pbest` among index neighbours `i-2 .. i+2` (a ring),
  or the global best when `T` toggles to the global topology. Velocity
  clamped to 0.1 per step. 20 steps per second. Initial positions uniform,
  velocities uniform in [-0.02, 0.02]², from `mulberry(30)`. GPU (mode C) or
  CPU: 32k is fine on the CPU.
- **Layout:** fireflies warm, with short trails; each `pbest` an ember
  (32,768 dim green points, total 65,536 motes); the global best a beacon.
  Relief shown faint.
- **The spark:** social weight `c2 = 3p` (vertical track). Space restarts.
  `set(p)` sets `c2` and restarts; the self-check waits 4 s.
- **Beats:** the swarm banks and turns as one; with high `c2` it collapses
  early into one valley; hold.
- **Captions:**
  - start: "Thirty thousand fireflies, each remembering the lowest place it has seen."
  - after 3 s: "Each steers between its own best and its neighbours' best."
  - `c2 > 2.4`: "Trust the crowd too much, and everyone crowds into the first good valley."
  - `c2 < 0.3`: "Trust only yourself, and nobody learns from anyone."
- **Codex:** "Particle swarm optimisation moves each particle by inertia plus
  pulls toward its own best point and its neighbours' best. The balance of
  the two pulls trades exploration for speed. Tag: exact."
- **Acceptance** (`--p=0.05,0.5,1`): `0.05` fireflies spread widely; `0.5`
  several clusters; `1` nearly all in one valley.
- **Out of scope:** constriction variants, parameter tables.

---

## O4 `simulated-annealing`: The forge (flagship)

- **File:** `optimisation/simulated-annealing.html`. **Tag:** exact;
  blackbody colour is an analogue.
- **Idea:** every grain of this metal is a guess, shaking with heat. Hot, it
  goes anywhere. Cool it slowly and the shaking settles into the deepest
  valley; quench it and it freezes where it stood.
- **Maths:** 65,536 Metropolis chains (36,864 phone) on the GPU (mode C).
  Each step: propose `x' = x + N(0, s(T)^2 I)` with `s(T) = 0.02 + 0.1 sqrt(T)`,
  reflect at the square's edges, accept with probability
  `min(1, exp(-(E(x') - E(x)) / T))`. Four steps per frame. The temperature
  `T` follows the spark, `p = 0` hot: `T = 10^(0.5 - 3 p)` (3.2 down to
  0.003). The equilibrium reference:
  the exact Boltzmann density `exp(-E / T) / Z(T)` on a 256² grid, computed on
  the GPU or CPU per frame when `T` changes, drawn as a faint glow under the
  chains, so a lag (or a quench) is visible as chains where the glow is not.
- **Light:** colour by temperature: map `log10 T` from 0.5 (white-hot) to
  -2.5 (dark red) onto a blackbody ramp: 6,500 K white, 4,000 K yellow-white,
  2,500 K orange, 1,500 K deep red (use a small table of linear RGB values
  for 1,000 to 6,500 K and interpolate). Brightness also falls as it cools,
  but the kit's exposure keeps the valleys readable. The relief is visible
  only by the chains' own light and the equilibrium glow.
- **The spark:** temperature (vertical track): `p = 0` hot, `p = 1` cold.
  Releasing the spark does nothing special. `R` reheats (sets `p = 0`
  instantly and scatters the chains uniformly). `set(p)` scatters the chains, then
  anneals them geometrically from `T(0)` to `T(p)` over 3,000 steps (a slow
  cooling, so `p = 1` shows the annealed result, not a quench). `?quench=1`
  makes `set(p)` jump straight to `T(p)` and run 3,000 steps there instead.
- **Beats:** anticipation: as it cools from white, the colour deepens to
  orange and the glow holds still for a breath before the valleys separate;
  then they separate. The quench: if `p` rises from below 0.3 to above 0.9
  within 1 s, the chains freeze in many valleys while the equilibrium glow
  sits in the deepest one: hold, with the caption.
- **Captions:**
  - start: "Every grain of this metal is a guess, shaking with heat."
  - `p < 0.2`: "Hot, it goes anywhere, uphill as easily as down."
  - cooling slowly through 0.5: "Cool it slowly, and the shaking settles into the deepest valley."
  - quench: "Cool it suddenly, and it freezes wherever it was: a brittle blade."
  - `p > 0.95`, cooled slowly: "Slow cooling finds the deepest valley. That patience is the whole method."
- **Codex:** "Metropolis accepts a worse move with probability
  `exp(-dE / T)`. At a fixed temperature the chains settle into the Boltzmann
  distribution `p ∝ exp(-E / T)`; as `T` falls it piles onto the lowest
  valley. Cooling slowly enough is guaranteed to find it (in theory, very
  slowly); in practice a geometric schedule is used. The colour is a
  blackbody's, by analogy. Tag: exact."
- **Acceptance** (`--p=0,0.5,1`): `0` white, chains spread everywhere; `0.5`
  orange, chains in several valleys; `1` dark red, nearly all chains in the
  deepest valley; `--p=1 --query=quench=1` dark red with chains frozen in
  many valleys while the equilibrium glow sits in the deepest.
- **Out of scope:** discrete problems (travelling salesman), schedule plots.
