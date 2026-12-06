# Linear algebra: The Glass Sky (L1 to L5)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. Every chapter depends only on K0.

## The world

The night sky itself is the object: stars you turn with your hand. Crystal,
prisms and caustics supply the light. **Dusk:** the kit sky's night.
**Arrival:** cyan, linear RGB `(0.07, 0.71, 0.77)`; pass it to the kit sky as
`arrival` and use it for whatever "arrives" (the found direction, the lit
match). Stars are white-blue `(0.75, 0.82, 1.0)` until they mean something.
Unless a card says otherwise: kit glow defaults, 65,536 motes on a laptop and
36,864 on a phone, the spark on Refocus's vertical track. World units: the
short screen axis spans about ±1.1.

---

## L1 `vectors-and-dot-product`: The solar field at dawn

- **File:** `linear-algebra/vectors-and-dot-product.html`. **Tag:** exact.
- **Idea:** twenty thousand solar panels across a desert, each facing its own
  way. The spark is the sun. Each panel glows with the power it catches, which
  is the dot product of where it faces and where the sun is.
- **Maths:** panel `i` has unit normal
  `n_i = (sin th cos ph, cos th, sin th sin ph)` (y up), `th` uniform in
  [0°, 70°], `ph` uniform in [0°, 360°), from `mulberry(101)`. Sun direction
  `l = (cos e sin az, sin e, cos e cos az)` for elevation `e` and azimuth
  `az`. Panel brightness `I_i = max(0, n_i · l)`, linear, no exponent, no
  tone tricks before the kit's tone map.
- **Layout:** a ground plane `y = 0`, panels on a 200 × 100 grid with jitter
  0.3 cells, spacing 0.1, centred in x, from z = 0.5 to z = 10.5 in front of a
  camera at height 1.6 looking down 12°, vertical field of view 40°; the
  horizon at about 30% from the top. Each panel is one mote (size by
  distance, 3 px near to 1 px far, in focus). The other 45,000 motes are sand
  haze close to the ground, lit by `0.15 max(0, l.y)` warm dust colour. Sky:
  the kit sky, `p` = the sun's elevation mapped to [0, 1].
- **The spark:** the sun, free 2D in the sky region: screen x maps to
  `az` in [-90°, 90°], screen y to `e` in [-10°, 90°]. `set(p)`: `e = -10 + 100p`
  degrees, `az = 30°`.
- **Beats:** start with the sun below the horizon, the field dark. Anticipation:
  as the sun crosses the horizon, one panel flares first (the one most
  tilted toward it), then a wave sweeps the field. Hover a panel (nearest
  panel to the pointer within 12 px): draw its normal and the sun's direction
  as two thin lines of light from the panel, and fade the other panels to
  40%.
- **Captions:**
  - start: "Twenty thousand panels, each facing its own way."
  - until the sun moves: "Raise the sun."
  - sun up: "Each panel catches the light in proportion to how closely it faces the sun."
  - hovering: "What it catches is the dot product of two arrows: where it faces, and where the sun is."
  - hovering a dark panel with the sun up: "Facing away, it catches nothing. The dot product is negative, and light cannot be."
- **Codex:** "For unit arrows, `n · l = cos(angle)`. A panel's power is
  exactly this, clipped at zero: Lambert's cosine law. The brightest panels
  are the best matches to the sun. Embeddings and attention use the same
  measure. Tag: exact."
- **Acceptance** (`--p=0.05,0.3,0.6,1`): `0.05` a few panels lit, one
  brightest; `0.3` a broad wave; `0.6` most of the field lit with clear
  variation; `1` (overhead) brightest overall, panels tilted most are dimmest.
- **Out of scope:** reflections, shadows between panels, a sun disc model.

---

## L2 `norms-and-projections`: A flood in a city

- **File:** `linear-algebra/norms-and-projections.html`. **Tag:** exact; the
  king's-move medium is an analogue.
- **Idea:** water spreads from where you hold it. In open water it spreads in
  circles, along streets in diamonds, with king's moves in squares. The first
  place the flood reaches a canal is the closest point to it: a projection.
- **Maths:** source `s`; the flood front at radius `tau` is
  `||x - s||_q = tau`, `q` in {2 (open water), 1 (streets), ∞ (king's
  moves)}. The canal is the line `n · x = c` with `n = (cos 25°, sin 25°)`,
  `c = -0.55`. First touch:
  - `q = 2`: distance `|n·s - c|`, touch at `s - (n·s - c) n`;
  - `q = 1`: distance `|n·s - c| / ||n||_∞`, touch at `s - ((n·s - c)/n_i) e_i`
    with `i = argmax |n_i|` (a corner of the diamond: only one coordinate
    changed);
  - `q = ∞`: distance `|n·s - c| / ||n||_1`, touch at
    `s - ((n·s - c)/||n||_1) sign(n)` (a corner of the square).
- **Layout:** a city from above: a street grid of spacing 0.08, blocks as
  dark rectangles with faint lit windows; the canal a band of dark water
  0.04 wide along the line. Water is 65,536 motes on a jittered grid over the
  whole city, each lit cyan when `||x - s||_q < tau`, brightest within 0.03
  of the front, dimmer (40%) inside.
- **The spark:** the source, free 2D. The flood animates: `tau` grows from 0
  at 0.35 units per second until it reaches the touch distance, then holds
  with the touch point flashing; moving the source restarts it from the
  current `tau` shrunk to the new touch distance if smaller. For `q = 2`
  draw the perpendicular from `s` to the canal with a small right-angle mark
  in light; for the others the axis-aligned path. Tap the sky or press `M` to
  cycle the medium (2, 1, ∞). `set(p)`: source at `(-0.8 + 1.6p, 0.35)`, flood
  at its touch distance; `?norm=1|2|inf`.
- **Beats:** the touch flash is the moment; with `q = 1`, dragging the source
  makes the touch point snap from one axis corner to the other while the
  `q = 2` point glides.
- **Captions:**
  - start: "Water spreads from where you hold it."
  - `q = 2`: "In open water it spreads in circles: the ordinary distance."
  - `q = 1`: "Along the streets it must go around the blocks: a diamond, the distance a taxi counts."
  - `q = ∞`: "Free to cut corners at no extra cost, it fills squares."
  - touch, `q = 2`: "The first place it reaches the canal is the closest point: the projection, at a right angle."
  - touch, `q = 1`: "The diamond touches first at a corner, where only one direction changed. That is why this distance makes answers sparse."
- **Codex:** "A norm is a way of measuring distance; its unit ball is the
  shape the flood fills. The closest point on a line is where the growing
  ball first touches it. For the ordinary norm that point is the orthogonal
  projection; for the L1 norm it is a corner, which is why L1 penalties pick
  sparse answers. Tag: exact (king's moves: an analogue of the max norm)."
- **Acceptance** (`--p=0.2,0.8` for each `?norm=`): six frames; circle,
  diamond and square fronts are unmistakable; each frame shows the touch
  point on the canal; for `norm=1` the touch moves along an axis from the
  source.
- **Out of scope:** p-norms other than three, higher dimensions.

---

## L3 `matrices-as-transformations`: Turn the sky (flagship)

- **File:** `linear-algebra/matrices-as-transformations.html`. **Tag:** exact.
- **Idea:** a hundred thousand stars. Take hold of one and move it, and the
  whole sky turns with it: a matrix says where every point goes, at once.
  Squeeze the sky and its light piles up; flatten it and the sky becomes one
  line.
- **Maths:** `y = A x` about the screen centre.
  - Pins: clicking near a star (within 14 px) pins its home `x_j`; dragging
    sets its target `y_j`. With one pin, `A` is the rotation-and-scale taking
    `x_1` to `y_1` (as complex numbers, `y_1 / x_1`). With two, the exact
    `A = [y_1 y_2][x_1 x_2]^-1` (if `|det [x_1 x_2]| < 1e-3`, fall back to
    one pin). With three or more, least squares `A = Y X^T (X X^T)^-1`, and
    each pin's misfit `A x_j - y_j` is drawn as a thin red-gold thread. At
    most five pins; `R` or a double tap clears them.
  - The shown `A` follows the solved `A` with the kit's spring applied to each
    entry (`k 70`, damping ratio 0.55), so the sky has weight.
  - Brightness: additive motes already make the sky's surface brightness
    scale with `1 / |det A|`; do not normalise it away. Clamp only through
    the kit's iris (`uFlux` falls as `|det A|` falls below 0.2, so a
    collapse blazes but does not burn to white).
- **Skies** (tap the sky away from stars, or `N`, cycles them):
  1. **The hand:** 100,000 stars (60,000 phone) from a 2D Gaussian of
     standard deviation 0.6, plus a constellation of 21 bright stars shaped
     like an open hand (wrist at `(0, -0.55)`, five fingers fanning up to
     `y = 0.5`), joined by faint lines of light.
  2. **Two kinds of star:** two Gaussian clusters, warm `(1, 0.6, 0.3)` at
     `(-0.35, 0.2)` and cool `(0.4, 0.7, 1)` at `(0.35, -0.2)`, standard
     deviation 0.22 each.
  3. **A ball in a shell:** warm stars in a disc of radius 0.3, cool stars in
     a ring from 0.6 to 0.8.
- **The spark:** the drag itself (free 2D on a star). `set(p)`:
  `A = R(90° p) diag(1, 1 - 0.99 p)`, no pins, sky 1; `?sky=2|3` selects
  the sky.
- **Beats:** the first drag is the moment: the hand constellation turns with
  the whole sky behind it. Flattening (`|det A| < 0.01`) collapses the sky to
  one line that blazes; in sky 2 the line shows two coloured bands; in sky 3
  the colours overlap to white.
- **Captions:**
  - start: "A hundred thousand stars."
  - until a drag: "Take hold of one and move it."
  - first drag: "The whole sky moves with it. A matrix says where every point goes, all at once."
  - `|det A| < 0.15`: "Squeeze the sky, and its light piles up."
  - `|det A| < 0.01`: "Flatten it, and the sky becomes one line."
  - three pins: "Three stars cannot all be obeyed. The sky now finds the best compromise."
  - sky 2 flattened with bands apart: "Seen along the right line, the two kinds of star part."
  - sky 3 flattened: "No line parts these. A matrix can turn, stretch and flatten, but it cannot cut a ring from its centre."
- **Codex:** "A 2×2 matrix is where the two axes go; every other point
  follows. Areas scale by `|det A|`, so the sky's density, and its light,
  scale by `1 / |det A|`. With more pins than the matrix can obey, it takes
  the least-squares fit. A linear map followed by a threshold can separate
  only what a straight line can. Tag: exact."
- **Acceptance** (`--p=0,0.5,0.9,1` and `--p=1 --query=sky=2`, `--query=sky=3`):
  `0` the hand upright; `0.5` turned 45° and squeezed vertically, brighter;
  `0.9` a narrow bright band; `1` a single blazing line; sky 2 at `1` shows
  two colour bands; sky 3 at `1` shows them mixed.
- **Out of scope:** translations, 3D, eigenvectors, a matrix readout.

---

## L4 `eigenvectors`: The sky has a spine

- **File:** `linear-algebra/eigenvectors.html`. **Tag:** exact.
- **Idea:** apply the same matrix to the whole sky again and again, as a long
  exposure. Stars streak and gather onto one glowing line: the direction the
  matrix only stretches. When the two stretches are close, the gathering
  slows; when they are equal, nothing gathers. Some matrices only turn, and
  leave a vortex.
- **Maths:** `A = V diag(1, rho) V^-1`, `V` with unit columns at 30° and 110°.
  Powers for any real `k >= 0`: `A^k = V diag(1, rho^k) V^-1` (`rho > 0`).
  Since `lambda_1 = 1`, `A^k x` already carries the normalisation
  `|lambda_1|^-k`; keep it that way (one scale for the whole sky, never each
  star by its own norm). Complex sky (`V` key): `A` with eigenvalues
  `0.97 e^{±0.35 i}`, real form `B = 0.97 P R(0.35) P^-1` with
  `P = [[1, 0.4], [0, 0.8]]`; normalised powers `(B / 0.97)^k` (real
  `k`: use `P R(0.35 k) P^-1`), so stars orbit ellipses forever.
- **Layout:** 100,000 stars (60,000 phone), Gaussian, standard deviation 0.55.
  Each star at `A^k x0`. The exposure: for 6,000 stars, threads from `k = 0`
  to the current `k` (48 samples on the analytic path), faint, cyan as they
  near the spine. The spine (the line through `v_1`) is not drawn; it appears
  because the stars make it. Once `k > 8`, a soft cyan glow along `v_1`
  marks it.
- **The spark:** `k = 12 p` (vertical track). The bead (left edge, as in the
  diffusion world's spec, `[` and `]`): `rho = 0.2 + 0.8 q`, default
  `q = 0.25` (`rho = 0.4`). `set(p)` as usual; `?q=`; `?complex=1`.
- **Beats:** anticipation: the first powers barely seem to change anything,
  then the cloud flattens fast. Hold at `k = 12` on the single line. Pull
  `rho` toward 1 and the line fattens back into the sky.
- **Captions:**
  - start: "Apply the same matrix again, and again."
  - `k > 3`: "Every star is pulled toward one line."
  - `k > 10`: "What is left is the matrix's spine: the direction it only stretches, never turns. An eigenvector."
  - `rho > 0.8`: "The closer the two stretches, the slower the pull."
  - `rho = 1` (`q = 1`): "When they are equal, no direction wins."
  - complex: "Some matrices only turn. They have no spine, only a vortex."
- **Codex:** "Write a star as `c_1 v_1 + c_2 v_2`. Then
  `A^k x = c_1 lambda_1^k v_1 + c_2 lambda_2^k v_2`. Divided by
  `lambda_1^k`, the second term shrinks as `(lambda_2 / lambda_1)^k`, so every
  star ends on the line of `v_1`. This is power iteration. Tag: exact."
- **Acceptance** (`--p=0,0.25,1` with `?q=0.25`; `--p=1 --query=q=0.95`;
  `--p=0.5 --query=complex=1`): `0` a round cloud; `0.25` an elongated cloud;
  `1` a thin line at 30°; the `q=0.95` frame still a broad cloud; the
  complex frame a swirled cloud with no line.
- **Out of scope:** 3D, computing eigenvectors on screen, negative eigenvalues.

---

## L5 `svd-low-rank`: The window from layers

- **File:** `linear-algebra/svd-low-rank.html`. **Tag:** exact.
- **Idea:** the rose window as a picture, rebuilt from crossed stripes of
  light, largest first. A dozen layers out of 256 and it is already there.
- **Maths:** rasterise Refocus's mixture (copy `buildComps()` and `glass()`)
  to three 256 × 256 channel matrices `R, G, B` over [-1.05, 1.05]²: pixel
  value `sum_k w_k exp(-|x - mu_k|^2 / (2 S0^2)) glass(mu_k)` per channel,
  each channel scaled to a maximum of 1. SVD of each channel by one-sided
  Jacobi in plain JS (in a Web Worker; `ready` waits for it). Rank-`k`
  reconstruction `A_k = sum_{i <= k} sigma_i u_i v_i^T`; fractional `k`
  weights the last term by `k - floor(k)`. Negative values clip to zero for
  display only.
- **Layout:** 65,536 motes, one per pixel, in focus, coloured by the
  reconstructed `(R, G, B)` at that pixel, occupying Refocus's window size.
  Below, a row of 64 small lamps (the first 64 singular values of the
  luminance-weighted sum, brightness `sigma_i / sigma_1` on a log scale), lit
  when included.
- **The spark:** `k = 64 p^2` (vertical track). `set(p)` as usual.
- **Beats:** at `k = 1` a single plaid cross of light; `k = 2..5` plaid; the
  moment of recognition around `k = 10`; hold there with a caption; the rest
  sharpens fine detail.
- **Captions:**
  - start (`k < 0.5`): "A picture is a grid of numbers."
  - `k` 1 to 3: "Each layer is one stripe pattern: a column times a row."
  - `k` 3 to 8: "Add layers, the strongest first."
  - `k` 9 to 16: "A dozen layers, out of two hundred and fifty-six, and the window is already here."
  - `k > 40`: "The rest is fine detail. Most of a picture lives in its first few layers."
- **Codex:** "Any matrix is a sum of rank-one layers
  `sigma_i u_i v_i^T`, strongest first (the singular value decomposition).
  Keeping the first `k` is the best rank-`k` approximation there is
  (Eckart and Young). Negative values are clipped for display. Tag: exact."
- **Acceptance** (`--p=0.13,0.3,0.42,1`): `0.13` (`k ≈ 1`) one plaid cross;
  `0.3` (`k ≈ 6`) blocky but suggestive; `0.42` (`k ≈ 11`) recognisably the
  window; `1` the full window.
- **Out of scope:** compression ratios, image upload, the SVD algorithm on
  screen.
