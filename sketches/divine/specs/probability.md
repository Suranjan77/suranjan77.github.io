# Probability: The Long Exposure (P1 to P5)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. Every chapter depends only on K0.

## The world

Photography at night on a coast. Samples are photons; a histogram is an
exposure that develops; probability is a share of the light. **Dusk:** the
kit sky's night, with a sea horizon (a darker band in the lower third).
**Arrival:** amber, linear RGB `(1.05, 0.49, 0.10)`. Long exposure is the
medium: most chapters keep an **exposure target**, an RGBA16F texture that
accumulates light additively and is shown through the kit's tone map; it can
be cleared and it develops (`exposure = accumulated / frames`, or a fixed
gain, as each card says). Kit glow defaults; 65,536 motes on a laptop,
36,864 on a phone, unless a card says otherwise.

---

## P1 `distributions-and-sampling`: Light rain

- **File:** `probability/distributions-and-sampling.html`. **Tag:** exact.
- **Idea:** drops of light enter from the left at every height alike, fly
  level until they meet a glowing curve, then fall to the floor. The floor
  develops into whatever shape you draw.
- **Maths:** a density `d` on [0, 1] as 64 bins (positive, normalised);
  `F` its cumulative (piecewise linear, `F(0) = 0`, `F(1) = 1`); a drop with
  uniform `u` flies at height `u` from the left wall to `x = F^-1(u)`
  (linear interpolation inside the bin), then falls to `y = 0` at the same
  `x`. Inverse transform: `x` has density `d`. Initial `d`: two bumps,
  `0.6 N(0.3, 0.07^2) + 0.4 N(0.72, 0.05^2)` (binned).
- **Layout:** a plot square of side 1 world unit, centred and raised so the
  floor sits at 60% of the height. The left wall a faint line; the curve
  `y = F(x)` a bright amber line; 50,000 drops in flight (mode B: each drop
  has `u` and a birth time; its position is a closed-form function of age:
  horizontal at 0.9 units per second, then a fall at 1.6). Drops landing add
  to the exposure: below the floor a histogram develops downward as
  luminous bars (64 bins, height = count / expected peak). The target density
  is a faint outline under the floor.
- **The spark:** a brush (free 2D) over the region under the floor: dragging
  sets the target density at the brush's `x` (a Gaussian dab of width 0.03)
  to the brush's depth below the floor. On release, `F` is recomputed, the
  curve re-forms with the kit spring over 0.6 s, and the exposure clears and
  re-develops. `set(p)`: blends the initial density toward an exponential
  `d(x) ∝ exp(-4x)` by `p`, recomputes, and runs the rain for 4 s
  (simulated) before the shot.
- **Beats:** the floor converging, speckle to shape, is the moment; hold when
  the histogram matches the outline within 5% per bin.
- **Captions:**
  - start: "Rain of light, falling at every height alike."
  - after 2 s: "Each drop flies until it meets the curve, then falls."
  - after 6 s: "Where the curve climbs steeply, many drops fall close together."
  - converged: "The floor develops into the shape of the density."
  - after a paint: "Draw any shape. The curve re-forms, and the rain obeys."
- **Codex:** "If `U` is uniform on (0, 1) and `F` is a cumulative
  distribution, `F^-1(U)` has distribution `F`. Steep parts of `F` gather
  the uniform rain into dense falls. Tag: exact."
- **Acceptance** (`--p=0,0.5,1`): drops visible in both phases; the curve;
  the histogram resembling two bumps at `0`, a decaying shape at `1`.
- **Out of scope:** rejection sampling, continuous distributions in closed
  form.

---

## P2 `bayes-rule`: The lantern census

- **File:** `probability/bayes-rule.html`. **Tag:** exact.
- **Idea:** a thousand lanterns, ten of them warm. Every lantern takes a test
  and it comes back positive. Each lantern now shines by how well it explains
  that, and still most of the light is cool. A second scene: every possible
  bias of a coin is a lantern; each flip dims the ones that explain it badly.
- **Maths:**
  - Scene 1: 1,000 lanterns, 10 warm (condition) and 990 cool. Test:
    sensitivity 0.9, false-positive rate 0.09. Weight after evidence
    strength `p`: warm `0.9^p`, cool `0.09^p` (`p = 1` is the full update;
    the interpolation is geometric and exact at both ends). Auto-exposure:
    brightness = weight / total weight × 1,000 (so the total light is
    constant). At `p = 1`: warm share `0.009 / (0.009 + 0.0891) = 9.2%`. A
    second test (`T`): multiply again: warm share 50.3%.
  - Scene 2 (`S`, or after scene 1's second test): 4,096 hypotheses
    `theta_i = (i + 0.5) / 4096`, uniform prior; flips from a hidden
    `theta = 0.7` drawn with `mulberry(7)`; after `n` flips with `h` heads,
    weight `theta^h (1 - theta)^(n - h)`, computed in logs, shown normalised
    to the maximum.
- **Layout:** scene 1: lanterns on a gentle hillside grid in perspective
  (40 × 25), each a cluster of 50 motes; warm `(1, 0.55, 0.15)`, cool
  `(0.45, 0.6, 1)`. Scene 2: the hypotheses as columns of 16 motes across the
  width (θ from left to right), each column's brightness its weight, with
  the flips themselves landing as small sparks on the beach below.
- **The spark:** scene 1: evidence strength `p` (vertical track); scene 2:
  the number of flips `n = round(300 p^2)`. `set(p)` drives scene 1 unless
  `?scene=2`.
- **Beats:** scene 1: as `p` rises, the cool hillside dims, then auto-exposure
  brings it back: the surprise is that it is still mostly cool. Hold.
  Scene 2: the lit band narrows on 0.7: learning is focusing.
- **Captions:**
  - scene 1 start: "A thousand lanterns. Ten are warm."
  - `p > 0.1`: "Every lantern took a test, and it came back positive."
  - `p > 0.6`: "Each lantern now shines by how well it explains a positive test."
  - `p = 1` held 1.5 s: "Still most of the light is cool: nine positives in ten are false. A rare thing stays rare."
  - second test: "Test again, and now it is a coin toss."
  - scene 2 start: "Which bias does this coin have? Every answer is a lantern."
  - `n > 5`: "Each flip dims the answers that explain it badly."
  - `n > 150`: "With every flip the light gathers. Learning is focusing."
- **Codex:** "`p(h | e) = p(e | h) p(h) / p(e)`: multiply each hypothesis's
  light by how well it predicts the evidence, then rescale so the total is
  one. A rare hypothesis stays rare unless the evidence is strong. Tag:
  exact."
- **Acceptance** (`--p=0,0.5,1` and `--p=0.2,1 --query=scene=2`): scene 1 at
  `1` shows a few warm lanterns among many cool ones, total brightness
  similar to `0`; scene 2 at `1` shows a narrow band near 70% of the width.
- **Out of scope:** conjugate priors by name, Bayes factors, numbers on
  screen.

---

## P3 `lln-and-clt`: The candle cathedral

- **File:** `probability/lln-and-clt.html`. **Tag:** exact.
- **Idea:** one candle flickering, then ten, then a hundred thousand. The
  hall's glow steadies (the law of large numbers), and the flicker that
  remains always takes the same shape (the central limit theorem).
- **Maths:** candle `i` at frame `t` has brightness `X = 2 h(i, t)`, `h` a
  uniform hash (the kit's `pcg` in GLSL and the same integer hash in JS with
  `Math.imul`, so the CPU sum is exactly what is drawn): mean 1, variance
  1/3, independent across candles and frames. Hall brightness
  `M_n = mean of the n candles`. The bell: `Z = (M_n - 1) sqrt(3n)`.
- **Layout:** the nave in one-point perspective, candles on stepped rows
  receding (the first `n` of 100,000 positions, nearest first; 60,000 on a
  phone, with the codex saying so). The hall's glow (a soft fill of the
  vault) at brightness `M_n`. Right side: a strip of long exposure plotting
  `M_n` over the last 6 s, scrolling left; under it, a histogram of the last
  3,000 values of `Z` (40 bins over [-4, 4]) as luminous bars, with the
  standard normal curve as a faint line.
- **The spark:** `n = round(10^(5p))` (vertical track). The histogram clears
  when `n` changes by more than 10%. `set(p)` sets `n` and simulates 3,000
  frames on the CPU before the shot.
- **Beats:** the strip calming as `n` rises is the moment; at 100,000 candles
  the hall glows steadily: hold.
- **Captions:**
  - `n = 1`: "One candle, flickering."
  - `n` from 8 to 15: "Ten."
  - `n` from 800 to 1,500: "A thousand. The hall's glow steadies."
  - `n > 2,000`, after 3 s: "The flicker that remains shrinks like one over the square root of their number."
  - histogram over 2,000 values and `n >= 5`: "And whatever flicker is left always takes the same shape: the bell."
  - `n > 90,000`: "A hundred thousand candles, burning steadily. Not one of them is steady."
- **Codex:** "The average of `n` independent flickers settles on their mean
  (the law of large numbers), with spread shrinking like `1 / sqrt(n)`, and
  its fluctuation, rescaled, approaches the normal distribution whatever the
  single flicker's shape (the central limit theorem). Tag: exact."
- **Acceptance** (`--p=0,0.2,0.6,1`): `0` one candle, flat histogram; `0.2`
  (`n = 10`) a bell-like histogram; `0.6` and `1` a calm strip and a bell.
- **Out of scope:** convergence rates beyond `1 / sqrt(n)`, other
  distributions.

---

## P4 `entropy-cross-entropy-kl`: Surprise has depth

- **File:** `probability/entropy-cross-entropy-kl.html`. **Tag:** exact.
- **Idea:** every message is a drop falling through a tree of yes-or-no
  forks; how far it falls is its surprise in bits. A tree built for the
  wrong world makes the drops fall deeper on average; built for the truth,
  the average fall is the entropy, and no tree does better.
- **Maths:** eight symbols with truth
  `p = (1/2, 1/4, 1/8, 1/16, 1/32, 1/64, 1/128, 1/128)`, entropy
  `H = 1.984375` bits. Four prefix-code trees, given by code lengths for
  symbols 1 to 8 (each satisfies Kraft's equality):
  - reversed `(7, 7, 6, 5, 4, 3, 2, 1)`: average 6.5078 bits;
  - uniform `(3, 3, 3, 3, 3, 3, 3, 3)`: average 3;
  - close `(1, 3, 3, 4, 4, 4, 5, 5)`: average 2.140625;
  - true `(1, 2, 3, 4, 5, 6, 7, 7)`: average 1.984375.
  Average depth `= sum p_i l_i` is the cross-entropy against the tree's
  implied `q_i = 2^-l_i`; the gap over `H` is the KL divergence. Assign
  codewords canonically (shortest first, in symbol order).
- **Layout:** the tree hangs from the top centre: forks are small lamps,
  depth levels 0.11 units apart, leaves at their depths, each leaf a coloured
  basin (eight hues). Drops: symbols sampled from `p` at 120 per second,
  each falling through the forks along its code (a slight swing at each
  fork), pooling briefly in its leaf; 50,000 motes of mist in the hall. A
  bright horizontal line of water at the running mean depth (last 2,000
  drops), and a faint fixed line at depth `H`.
- **The spark:** the tree, `p` from 0 to 1 across the four trees at
  `0, 1/3, 2/3, 1`; between notches the leaves slide (spring) toward the
  next tree's positions. `set(p)` snaps to the nearest tree and drops 2,000
  symbols instantly.
- **Beats:** sliding toward the truth, the water line sinks to the faint
  line and stops on it: hold.
- **Captions:**
  - start: "Every message is a drop falling through a tree of choices."
  - after 3 s: "Each fork is one yes or no: one bit."
  - reversed tree: "A tree built for the wrong world makes the common drops fall furthest."
  - uniform or close tree: "Common drops should fall a short way, rare ones far."
  - true tree, water on the line: "Built for the truth, the average fall is the entropy. No tree does better."
- **Codex:** "A symbol of probability `q` gets a code of `-log2 q` bits.
  Coding the truth `p` with a code built for `q` costs `sum p log 1/q` bits
  on average (cross-entropy): the entropy `H(p)` plus the KL divergence.
  These probabilities are powers of one half, so the tree is exact; for
  others the best tree is within one bit of the entropy. Tag: exact."
- **Acceptance** (`--p=0,0.34,0.67,1`): four different trees; the water line
  at depths in the order 6.5, 3, 2.14, 1.98 bits (visibly sinking), the last
  on the faint line.
- **Out of scope:** Huffman's algorithm on screen, continuous entropy.

---

## P5 `maximum-likelihood`: The lighthouse (flagship)

- **File:** `probability/maximum-likelihood.html`. **Tag:** exact.
- **Idea:** somewhere offshore is a lighthouse you cannot see, only where its
  flashes land on the coast. Guess where it stands. Each guess is lit by how
  well it explains every flash at once. One far flash drags the average; the
  likelihood barely moves.
- **Maths:** coast `y = 0`; lighthouse at `(a, b)` = `(0.3, 0.35)`, hidden.
  Flash `i`: `theta_i` uniform in (-π/2, π/2) from `mulberry(1859)`, landing
  `x_i = a + b tan(theta_i)` (Cauchy). Log-likelihood of a guess
  `(â, b̂)`: `l = sum_i [log b̂ - log π - log(b̂^2 + (x_i - â)^2)]`. The plate:
  `exp(l(â, b̂) - l_max)` over the sea region (`â` in [-1.5, 1.5], `b̂` in
  [0.02, 1.2]) on a 256 × 128 grid (GPU or CPU per new flash). The running
  mean of the `x_i` is marked on the coast.
- **Layout:** the coast a line of pale sand in the lower third; the sea above
  it dark; flashes: a beam from the hidden lighthouse to the landing point,
  visible for 0.4 s, and a mark on the sand that stays (the exposure).
  Marks beyond the screen show as an arrow-light at the edge with the
  distance in their brightness. The plate is a soft amber glow over the sea,
  brightest at the maximum, with the maximum marked by a small star. The
  mean is a cool white tick on the sand.
- **The spark:** the guess `(â, b̂)`, free 2D over the sea; it shows its
  own likelihood as its brightness and a short ring. Flashes arrive one each
  0.25 s up to 400. `set(p)`: `n = round(400 p)` flashes instantly, guess at
  the maximum. `L` reveals the lighthouse (after 200 flashes, also automatic).
- **Beats:** a far flash (`|x_i - a| > 5b`) lands: the mean tick leaps; the
  plate's maximum barely moves: hold 1.5 s with the caption. The reveal at
  the end: the lighthouse lights up beside the brightest guess.
- **Captions:**
  - start: "Somewhere out there is a lighthouse. You see only where its flashes land."
  - after 8 flashes: "Guess where it stands."
  - after the first guess move: "Each guess is lit by how well it explains every flash at once."
  - far flash: "One flash landed far away. The average leapt. The likelihood barely moved."
  - reveal: "The brightest guess, the most likely one, is close. The average never settles: this light has no average."
- **Codex:** "A beam at a uniformly random angle lands at
  `a + b tan(theta)`: a Cauchy distribution, whose mean does not exist. The
  sample mean never settles, but the maximum-likelihood estimate converges to
  the truth. Tag: exact."
- **Acceptance** (`--p=0.05,0.3,1`): marks on the coast increasing; the plate
  glowing with a maximum near `(0.3, 0.35)` at `1`; the mean tick visibly
  off the maximum's `â` in at least one frame.
- **Out of scope:** confidence intervals, other distributions.
