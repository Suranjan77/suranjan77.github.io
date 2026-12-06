# Classical machine learning: The Gallery (M1 to M6)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. Every chapter depends only on K0.

## The world

A gallery of rooms, each a different way of dividing a plane: springs, a
braid of worlds, stained glass, a road, Mondrian. Classification is
partition, and partition is composition. **Dusk:** the kit sky's night, read
as the gallery's dark walls. **Arrival:** coral, linear RGB
`(1.06, 0.25, 0.26)`. Classes are coral, cyan `(0.07, 0.71, 0.77)` and gold
`(1, 0.62, 0.12)`; truth curves are pale white. Kit glow defaults; 65,536
motes on a laptop, 36,864 on a phone, unless a card says otherwise. World
units: the plotted plane is [-1, 1]² fitted to `0.85 min(W, H)`.

**Shared data** (M5 and M6 use the same set; copy this function into both):
`gallery(n = 240, seed = 3)`: three classes of 80 points; class 0 (coral)
from `N((-0.45, 0.35), 0.18^2 I)`; class 1 (cyan) from a crescent:
angle uniform in [200°, 340°], radius `0.55 + N(0, 0.06^2)`, centred at
`(0.05, 0.25)`; class 2 (gold) from `N((0.45, 0.45), 0.15^2 I)` plus 10 points
from `N((-0.2, -0.6), 0.1^2 I)`. Points clipped to [-1, 1]². Random numbers
from `mulberry(seed)`, Gaussians by Box-Muller, drawn in that order.

---

## M1 `regression`: The springs

- **File:** `classical-ml/regression.html`. **Tag:** exact.
- **Idea:** a rod of light tied to every star by a spring that stays
  vertical. Pull it away and let go: it comes to rest on the least-squares
  line. A far star pulls hard, because a spring's energy grows with the
  square of its stretch.
- **Maths:** 40 stars, `x_i` uniform in [-0.9, 0.9],
  `y_i = 0.6 x_i + 0.1 + N(0, 0.12^2)` (`mulberry(40)`); star 40 is draggable
  (the outlier, starting on the line). Rod `y = m x + c`. Energy
  `E = sum k/2 (y_i - m x_i - c)^2`, `k = 1`. Dynamics:
  `m'' = -dE/dm - 2 m'`, `c'' = -dE/dc - 2 c'` (unit masses; semi-implicit
  Euler, 8 sub-steps a frame). Equilibrium = least squares. Huber springs
  (`H` toggles): force `k e` for `|e| <= 0.15`, `0.15 k sign(e)` beyond.
- **Layout:** stars as bright points; each spring a vertical coil of light
  (a sine wiggle of 6 turns along the gap) with brightness ∝ its energy;
  the rod a bar of coral light across the plane; the least-squares line as a
  faint ghost (shown only after the first settle). Motes: coils and rod are
  drawn as motes (about 20,000), with 45,000 dust motes in the gallery air.
- **The spark:** grab the rod anywhere (free 2D): while held, the rod passes
  through the pointer with its slope kept; release to let it spring back.
  Dragging star 40 moves the outlier. `set(p)`: the rod held at slope
  `0.6 + 1.2 (p - 0.5)` through `(0, 0.1)`; `?release=1` releases it and
  waits 3 s.
- **Beats:** release is the moment: the rod oscillates, damps, settles.
  Drag the outlier far and the rod swings toward it; with Huber, it barely
  moves.
- **Captions:**
  - start: "A rod of light, tied to every star by a spring."
  - until a grab: "Pull it away and let go."
  - settled: "It comes to rest where the springs' total energy is least: the least-squares line."
  - outlier dragged more than 0.5 off: "A far star pulls hard. A spring's energy grows with the square of its stretch."
  - Huber on: "Give the springs a limit, and one wild star can no longer drag the rod."
- **Codex:** "Vertical springs store `k e^2 / 2`, so the rod's resting place
  minimises the sum of squared vertical errors: least squares, exactly. Huber
  springs cap the force, which makes the fit robust. Tag: exact."
- **Acceptance** (`--p=0,1` and `--p=0 --query=release=1`): the rod held at
  two slopes with stretched, bright springs; after release, on the ghost line.
- **Out of scope:** logistic regression (the codex may mention it), multiple
  inputs.

---

## M2 `bias-variance-overfitting`: The multiverse braid

- **File:** `classical-ml/bias-variance-overfitting.html`. **Tag:** exact.
- **Idea:** a thousand worlds, each with its own twenty measurements, each
  fitted with the same kind of curve, drawn as one luminous braid. Bias is
  where the braid's centre sits; variance is its width.
- **Maths:** truth `f(x) = sin(2.5 x)` on [-1, 1]. World `w`: 20 points,
  `x` uniform, `y = f(x) + N(0, 0.25^2)` (`mulberry(1000 + w)`). Fit a
  polynomial of degree `d` by least squares in the Legendre basis (normal
  equations with a ridge of `1e-8` for stability), `d = 0 .. 15`. Evaluate
  each fit at 64 points. Bias² and variance at each `x` from the 1,000 fits.
- **Layout:** 1,000 curves × 64 points = 64,000 motes, each curve faint
  coral, additive, so the braid's density shows itself; the mean curve
  brighter; the truth a thin pale line. Curves are clipped to `|y| < 1.6`.
- **The spark:** `d = 15 p` (vertical track); fractional `d` blends the fits
  of `floor(d)` and `ceil(d)` point by point. All fits for all `d` are
  precomputed at load (`ready` waits).
- **Beats:** low `d`: tight and wrong; mid `d`: tight and right; high `d`:
  the braid frays into fibres at the edges. Hold at the fray.
- **Captions:**
  - start (`d <= 1`): "A thousand worlds, each with its own twenty measurements. Fit each with a straight line: they agree, and all miss."
  - `d` 3 to 6: "Give them a little freedom, and they agree on the truth."
  - `d >= 11`: "Give them too much, and each chases its own noise. The braid frays."
- **Codex:** "Expected error = bias² + variance + noise. Bias is how far the
  average fit is from the truth; variance is how much fits disagree from
  world to world. Flexibility trades one for the other. Tag: exact."
- **Acceptance** (`--p=0.07,0.33,1`): `0.07` a tight, nearly straight braid
  off the truth; `0.33` a tight braid on the sine; `1` a wide, frayed braid.
- **Out of scope:** regularisation, cross-validation, error plots.

---

## M3 `k-nearest-neighbours`: Stained-glass territories

- **File:** `classical-ml/k-nearest-neighbours.html`. **Tag:** exact.
- **Idea:** every training point owns the glass nearest to it. Let each pane
  ask its `k` nearest points, and the glass frosts at the borders; ask
  everyone, and the window takes the majority's colour.
- **Maths:** 60 points, three classes: `gallery(60, seed = 9)` (the shared
  function with `n = 60`). For each location: the `k` nearest points
  (Euclidean), vote shares `v_c`; colour `sum_c v_c colour_c`, and a white
  frost `0.6 (1 - max_c v_c)` added. Ties are left as their mix.
- **Layout:** 65,536 motes on a jittered grid, each coloured by the vote at
  its position (computed in the vertex shader with the 60 points in a uniform
  array), in focus like glass frit; for `k = 1` the Voronoi borders are dark
  lead lines (where the nearest and second-nearest point differ in class,
  darken). Points as bright leads.
- **The spark:** drag a lead (nearest within 16 px). The bead (left edge, as
  defined in the diffusion world's spec): `k = 1 + 2 round(29 q)` (1 to 59,
  odd). `set(p)`: `k = 1 + 2 round(29 p)`.
- **Beats:** dragging a lead makes its territory reflow live; raising `k`
  softens borders, then washes the window.
- **Captions:**
  - start: "Every point of light owns the glass nearest to it."
  - first drag: "Move one, and its territory reflows."
  - `k >= 5`: "Let each pane ask its k nearest neighbours, and the glass frosts at the borders."
  - `k >= 45`: "Ask everyone, and the whole window takes the majority's colour."
- **Codex:** "k-nearest neighbours predicts by a vote of the `k` closest
  training points. With `k = 1` the regions are Voronoi cells; larger `k`
  smooths the boundary, and at `k = n` it predicts the majority everywhere.
  Tag: exact."
- **Acceptance** (`--p=0,0.15,1`): `0` sharp cells with lead lines; `0.15`
  softened, frosted borders; `1` nearly uniform colour.
- **Out of scope:** distance weighting, other metrics.

---

## M4 `support-vector-machines`: The widest road

- **File:** `classical-ml/support-vector-machines.html`. **Tag:** exact.
- **Idea:** build the widest road between two villages. Only the houses at
  its edges matter. Lift the plane into a hill and a flat road becomes a
  circle.
- **Maths:** villages: 30 coral houses `N((-0.4, -0.2), 0.16^2 I)` and 30
  cyan `N((0.4, 0.25), 0.16^2 I)` (`mulberry(31)`), resampled until linearly
  separable. Hard-margin SVM by solving the dual QP exactly (60 variables:
  SMO to tolerance `1e-6`, or an active-set method); `w, b`; margin
  `1 / |w|`; support vectors where the dual variable `> 1e-6`. Ring sky
  (`V`): coral in the disc of radius 0.3, cyan in the ring 0.55 to 0.8; lift
  `(x, y) -> (x, y, x^2 + y^2)`; the separating plane in the lifted space is
  `z = c` with `c` halfway between the classes' radii squared.
- **Layout:** houses as small lit squares; the road a band of soft light
  between `w·x + b = ±rho`; its edges bright; support houses lit gold. The
  ring sky's lift is a 3D view (perspective, the camera tilting 55° over
  2.5 s): the paraboloid drawn as a mesh of motes, houses on it, the plane
  as a sheet of light; then the camera returns overhead and the road is a
  circle.
- **The spark:** the road's half-width `rho = rho_max (0.15 + 0.85 p) / 0.85`
  clamped at `rho_max` (vertical track; past the maximum the road stops and
  its edges flash). Dragging a house (free 2D) re-solves live. `set(p)` as
  usual; `?sky=ring` and `?lift=1`.
- **Beats:** widening until houses stop it is the moment; the touching
  houses light. Dragging an unlit house changes nothing; a lit one swings the
  road.
- **Captions:**
  - start: "Two villages. Build the widest road between them."
  - until the maximum: "Widen it until houses stop it."
  - at the maximum: "Only the houses at the road's edge matter: the support vectors."
  - dragging an unlit house: "Move any other house, and nothing changes."
  - dragging a lit house: "Move a support, and the whole road swings."
  - ring sky: "No straight road parts a village from the ring around it."
  - lift: "Lift every house by its distance from the centre, squared. Now a flat plane parts them. Seen from above, it is a circle."
- **Codex:** "A support vector machine finds the separating line with the
  widest margin; the solution depends only on the points touching the
  margin. A feature map such as `(x, y, x^2 + y^2)` makes curved boundaries
  linear in a higher space: the kernel trick, made visible. Tag: exact."
- **Acceptance** (`--p=0.3,1` and `--p=1 --query=sky=ring&lift=1`): a narrow
  road; the widest road with gold support houses; the lifted view with the
  sheet between the classes.
- **Out of scope:** soft margins, kernels other than the one lift.

---

## M5 `decision-trees`: Mondrian

- **File:** `classical-ml/decision-trees.html`. **Tag:** exact.
- **Idea:** each split is a straight line of light across the canvas,
  wherever it best separates the colours; each region takes its majority's
  colour. A deep enough tree paints a Mondrian around every point.
- **Maths:** CART on `gallery(240, 3)`: at each node, try every threshold
  between sorted neighbouring values on both axes; take the split with the
  largest Gini decrease; stop when pure or at depth 12. Splits are revealed
  in breadth-first order (by depth, then left to right).
- **Layout:** the canvas a white-cream ground; split lines thick dark-gold
  (Mondrian's black, in light: deep gold `(0.5, 0.35, 0.1)`); leaf
  rectangles filled with the majority colour at opacity
  `0.25 + 0.6 purity`, as 65,536 motes on a grid; points as small bright dots
  with a dark rim.
- **The spark:** the number of splits shown, `s = round(S p)` with `S` the
  total (vertical track). A new line draws itself from one edge to the
  other over 0.3 s.
- **Beats:** the first few lines carve big blocks (the satisfying ones); late
  lines are tiny rooms around single points: hold on a room.
- **Captions:**
  - start: "Each split is one straight cut, wherever it best separates the colours."
  - `s >= 3`: "Each region takes the colour of most of its points."
  - `s > 0.7 S`: "Cut too often, and every point gets a room of its own. That is memorising, not learning."
- **Codex:** "A decision tree splits the plane by one feature at a time,
  choosing each cut greedily to make the regions purer (Gini impurity). Deep
  trees fit the training data exactly and generalise poorly. Tag: exact."
- **Acceptance** (`--p=0.05,0.3,1`): one or two lines; a clear Mondrian;
  many small rooms.
- **Out of scope:** pruning, regression trees, entropy as the criterion.

---

## M6 `random-forests`: A thousand Mondrians (flagship)

- **File:** `classical-ml/random-forests.html`. **Tag:** exact.
- **Idea:** one tree paints a hard, overconfident Mondrian. Grow another on a
  resampled gallery, with a random choice of cut at every step, and lay a
  thousand over one another: the hard edges melt into a sunset, and the glass
  turns pale where the trees disagree.
- **Maths:** 1,000 trees, each on a bootstrap sample of `gallery(240, 3)`
  (`mulberry(500 + t)`), each split choosing one feature at random and the
  best threshold on it (Gini), grown to purity. Forest prediction at a point:
  the mean of the trees' leaf class proportions. Uncertainty: entropy of the
  mean proportions, divided by `log 3`. Precompute all trees at load (in a
  Web Worker; `ready` waits), and per tree an evaluation on the 256² grid
  (store a running sum of proportions for each prefix length at 1, 2, 3, 5,
  10, 20, 50, 100, 200, 500, 1000 trees).
- **Layout:** as M5's canvas: 65,536 motes on a 256² grid coloured by the
  forest's mean proportions, with white added `0.7 × uncertainty`. The newest
  tree's split lines flash over the canvas for 0.4 s each time trees are
  added (only for the first 20). Points as in M5.
- **The spark:** the number of trees, `T = round(1000^p)` (vertical track),
  shown via the nearest stored prefix with a cross-fade.
- **Beats:** at `T = 1` a hard Mondrian; the first dozen trees flash their
  lines one after another (anticipation); by 50 the canvas is a watercolour;
  hold at 1,000 on the soft sunset with pale borders.
- **Captions:**
  - `T = 1`: "One tree paints a hard, overconfident Mondrian."
  - `T` 2 to 10: "Grow another on a resampled gallery, with a random choice of cut at every step."
  - `T` 20 to 200: "Lay them over one another."
  - `T >= 500`: "The hard edges melt into a sunset. Where the trees disagree, the glass turns pale: that is the honest uncertainty."
- **Codex:** "A random forest averages many deep trees, each trained on a
  bootstrap sample with random feature choices. Each tree is overconfident;
  their disagreement, averaged, becomes calibrated uncertainty, and the
  average generalises far better than any one tree. Tag: exact."
- **Acceptance** (`--p=0,0.33,1`): `0` hard rectangles; `0.33` (`T = 10`)
  softened; `1` smooth gradients with pale bands at class borders.
- **Out of scope:** feature importance, out-of-bag error, boosting.
