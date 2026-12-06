# Diffusion: The Hour Before Dawn (D1 to D5)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. All five chapters depend only on K0, and run in parallel.

## The world

Every chapter happens in Refocus's place: the same rose window, the same sky,
the same dusk and dawn, the same spark. The camera does not move. Reuse, do
not redesign: the user approved this look.

**Shared maths** (all from [refocus.html](../refocus.html); copy it, do not
re-derive it):

- The picture: Refocus's `buildComps()`, `K` components, each an isotropic
  Gaussian of standard deviation `S0 = 0.019` with weight `w_k`.
- The forward process (VP): `x_t = a(t) x0 + s(t) e`, `e ~ N(0, I)`,
  `a(t) = exp(-(0.1 t + 9.95 t^2) / 2)`, `s(t) = sqrt(1 - a(t)^2)`,
  `beta(t) = 0.1 + 19.9 t`.
- The noised mixture: component `k` becomes `N(a mu_k, v)` with
  `v = a^2 S0^2 + s^2`, shared by every component.
- Posterior weights: `w_k(x) ∝ w_k exp(-|x - a mu_k|^2 / (2v))`, computed with
  the max-subtraction (online softmax) of Refocus's shader.
- Score: `score(x, t) = (a m(x) - x) / v`, `m(x) = sum_k w_k(x) mu_k`.
- Tweedie: `E[x0 | x_t = x] = (x + s^2 score) / a`.
- Time grid: log-SNR `lambda = ln(a^2 / s^2)` from `LMIN = -6.5` (static) to
  `LMAX = 9` (picture); `t(lambda)` is Refocus's `tOfL`. The spark's `p` maps
  to `lambda = LMIN + (LMAX - LMIN) p` everywhere in this world, so the same
  `p` is the same noise level in every chapter.
- Clean samples: where a chapter needs a clean point per mote, mote `i` picks
  component `k` by its weight (cumulative weights, a uniform from the mote's
  hash) and adds `S0` times a Gaussian pair from the hash. Precompute these
  on the CPU into an RG32F texture `x0Tex` (side × side). Its noise `e` is
  Refocus's `gaussianPairs(N, 20261206)`.

**Light:** 65,536 motes on a laptop, 36,864 on a phone, exactly as Refocus.
Mote focus, size, colour (`glass()` of the final position, fog colours
before), the iris, bloom, rays and grain: all the kit's defaults. Arrival
colours: Refocus's dawn.

**Secondary handle (D2, D3, D4).** A small bead of light on a vertical track
at the left edge (8% of the width in from the left, from 80% to 30% of the
height), a third the spark's size, with the same spring. It is drawn with the
kit's spark shader at intensity 0.5 and no streak. Keyboard: `[` and `]` step
it by one notch (or 0.05), with `Shift` for larger steps. It has its own
`aria` slider (a visually hidden `<input type="range">` mirrored to it is
fine). The test hook gains `set2(q)` and the URL `?q=`.

---

## D1 `forward-noising`: Dusk

- **File:** `sketches/divine/diffusion/forward-noising.html`. **Tag:** exact.
- **Idea:** the window drowns in its own sky. Every grain carries its own
  fixed noise and lets a little more of it in as the light goes. Two
  schedules are two kinds of sunset.
- **Maths:** mode B. Vertex shader: `x = a x0 + s e` from `x0Tex` and the
  noise texture, `a, s` from `lambda(p)`: `a^2 = sigmoid(lambda)`,
  `s^2 = sigmoid(-lambda)` (this holds for any schedule). A second schedule,
  the cosine schedule, changes only how **time** maps to `lambda`; the
  spark's `p` is time here, `t = 1 - p`:
  - linear (default): `a(t)` as above;
  - cosine: `a(t)^2 = f(t) / f(0)`, `f(t) = cos^2(((t + 0.008) / 1.008) (pi / 2))`,
    with `a^2` clamped to at least `1e-5`.
  The motes use `lambda(t)` from the current schedule. Note this departs from
  the world's `p -> lambda` rule on purpose: here the reader is pulling
  *time*, and the schedule is the point.
- **Star trails:** with `a = cos phi`, `s = sin phi`, each grain's path is
  `x(phi) = cos phi x0 + sin phi e`, a quarter of an ellipse. Threads draw
  it analytically (64 segments from `phi = 0` to the current `phi`) for up
  to 250 grains within 0.11 of the cursor, as in Refocus's thread colours.
- **Layout:** Refocus's. **The spark:** Refocus's vertical track; `p = 1` is
  the picture (top), `p = 0` full dusk.
- **Beats:**
  1. Load at `p = 0` (dusk). Autoplay up to `p = 1` over 5 s with the
     spring (an establishing shot), then hand over.
  2. The reader pulls down. Anticipation: through `p = 1 .. 0.8` almost
     nothing moves (log-SNR spacing does this for free); then the colours
     bleed (`glass` fades to fog with Refocus's `mg` curve).
  3. Hold at dusk: one round glow, the window gone.
  4. Tapping or clicking the sky (not the spark), or the `S` key, swaps the
     schedule. The sky's colour follows `a^2` of the current schedule, so the
     cosine sunset visibly keeps its light longer at the same `p`.
- **Captions:**
  - at the end of the intro: "This is the picture."
  - 2 s later, until the spark moves: "Pull the light down into the dusk."
  - `0.4 < p < 0.85` while descending: "Every grain keeps its own noise, and lets in a little more of it each moment."
  - `p < 0.08`: "By full dusk, nothing tells one picture from another."
  - after a schedule swap, once: "Another schedule, another sunset: the same noise, let in at a different pace."
  - hovering with threads: "Each grain travels a quarter of an ellipse, from its place to its own noise."
- **Codex:** "Noising is a formula, not a process you must simulate:
  `x_t = a_t x_0 + s_t e`, with `a_t^2 + s_t^2 = 1`. The schedule only decides
  how fast `a_t` falls. Tag: exact."
- **Acceptance** (`--p=1,0.7,0.45,0` and `--p=0.5 --query=sched=cos`): `p=1`
  the sharp window; `p=0.7` recognisable and softening; `p=0.45` no petals,
  colour mostly gone; `p=0` one round indigo glow. The cosine frame at 0.5 is
  visibly less noised than the linear frame at 0.5. Add `?sched=cos`.
- **Out of scope:** the reverse process, more than two schedules, any plot of
  the schedule.

---

## D2 `score-and-denoising`: Where did you come from?

- **File:** `sketches/divine/diffusion/score-and-denoising.html`. **Tag:** exact.
- **Idea:** pick up one grain of the static; the parts of the window it could
  have come from light up, and the best guess of its origin shows as a small
  spark, which can sit where there is no glass at all.
- **Maths:** posterior weights `w_k(x)`, the score and Tweedie's mean as in
  the world section, computed on the CPU each frame for the grain only
  (`K` is about 1,000: cheap). Upload `w_k(x) / max_k w_k(x)` to a 1024×1
  R32F texture each frame.
- **What is drawn:**
  - the static at the bead's noise level (D1's mode B formula), dimmed to 35%;
  - the clean window as a ghost (the `x0Tex` positions, in focus, `glass()`
    colours) at 4% brightness, each mote multiplied by `1 + 30 w̃_k` for its
    component `k`, so the possible origins blaze;
  - the grain: the spark, free in 2D (`axis: 'xy'`), drawn with the kit
    shader;
  - the guess: a small spark (half size, warm white) at Tweedie's mean,
    joined to the grain by a thread of light;
  - an arrow of light from the grain along the score, length `0.15 v |score|`
    capped at 0.3 world units.
- **Bead:** the noise level, `lambda = -4 + 10 q`, default `q = 0.4`
  (`lambda = 0`, `a^2 = 0.5`).
- **The spark:** free 2D drag anywhere. The hook's `set(p)` places the grain
  at `(-1 + 2p, 0.2)` in world units (a line that crosses petals and gaps).
- **Beats:** the lit patch swims over the panes as the grain moves; it splits
  when the grain sits between petals (the top two weights each above 0.3);
  hold when the guess lands where the picture's density is low.
- **Captions:**
  - start: "Pick up one grain of the static."
  - first drag: "The light shows every place in the picture it could have come from."
  - split: "Between two panes, it could have come from either."
  - guess in empty glass (clean density at the guess under 5% of its max) and the
    grain still for 1.5 s: "The best guess is the middle of what might have been, which may be nowhere at all."
  - bead below `q = 0.25` once: "With more noise, the guess retreats to the middle of everything."
  - bead above `q = 0.75` once: "With less noise, it grows certain."
- **Codex:** "The score points from the grain toward the average of its
  possible origins: `score = (a m - x) / v`. Tweedie's formula turns it into
  the best guess, `(x + s^2 score) / a`. Denoising and the score are the same
  knowledge. Tag: exact."
- **Acceptance** (`--p=0.2,0.5,0.8` and `--p=0.5 --query=q=0.1`, `--query=q=0.9`):
  the lit patch differs between the three positions; at `q = 0.1` most of the
  window is faintly lit and the guess is near the centre; at `q = 0.9` one
  pane is lit and the guess sits in it.
- **Out of scope:** sampling, trajectories, more than one grain.

---

## D3 `reverse-sampling`: Refocus, and the count of steps (flagship)

- **File:** `sketches/divine/diffusion/reverse-sampling.html`. **Tag:** exact.
- **Idea:** Refocus itself, plus the bead: the number of steps. Too few, and
  every grain lands on the average of where it might go.
- **Maths:**
  - The bead picks `n` from `[1, 2, 3, 5, 8, 13, 21, 34, ∞]` (nine notches).
  - `∞` is Refocus's atlas exactly (Heun, 48 slices × 3 sub-steps).
  - Finite `n`: DDIM (deterministic) with `n` steps on the log-SNR grid
    `lambda_j = LMIN + (LMAX - LMIN) j / n`, `j = 0 .. n`. One step from
    `(a, s)` to `(a', s')`: `x0hat = (x + s^2 score(x)) / a`,
    `ehat = -s score(x)`, `x' = a' x0hat + s' ehat`. Use the kit's
    `stepGLSL` with `n + 1` slices; draw with `atlasPosLinear` so the jumps
    between steps are honest straight segments.
  - `D` toggles stochastic sampling (DDPM-like, `eta = 1`):
    `sigma = (s' / s) sqrt(1 - a^2 / a'^2)`,
    `x' = a' x0hat + sqrt(s'^2 - sigma^2) ehat + sigma z`, with `z` a
    Gaussian pair from `pcg(id, slice)` (fixed, so it is reproducible). With
    `∞`, `D` uses `n = 34`.
  - Re-solve when the bead is released (finite `n` costs `n` passes: instant).
- **The spark:** Refocus's, scrubbing time. With finite `n`, `p` scrubs
  across the `n` steps (`slice = p n`).
- **Beats:** the main arc is Refocus's. The new moment: at `p = 1`, pull the
  bead down; at each notch the window re-forms, smearing; at `n = 1` every
  grain lands on one blurred glow near the centre (the average of the
  picture). Hold. Push it back up: the panes return.
- **Captions:** Refocus's four lines, unchanged, plus:
  - bead at `n <= 2` with `p > 0.95`: "Too few steps, and every grain lands on the average of where it might go."
  - `n` from 5 to 13: "A few more steps, and the panes come back."
  - back to `∞` after a change: "Follow the flow closely, and every grain finds its pane."
  - after `D` once: "Fresh noise at every step: the grains wander, and still arrive."
- **Codex:** "Sampling solves an equation backwards from noise. With one
  step, the solver can only jump to the best guess, which is the average of
  the picture. Each step re-guesses from closer in. Tag: exact."
- **Acceptance** (`--p=0,0.55,1` with `?q=1`, and `--p=1` with `?q=0`, `?q=0.5`):
  `q=1` matches Refocus; `q=0` (`n=1`) is a blurred glow with no panes;
  `q=0.5` (`n=8`) shows the window with soft, smeared panes.
- **Out of scope:** other samplers (Heun's variants, DPM-Solver), timing
  charts, a step-count number on screen (the codex may state it).

---

## D4 `guidance`: Two windows

- **File:** `sketches/divine/diffusion/guidance.html`. **Tag:** exact.
- **Idea:** two pictures share one sky: the rose window and a crescent moon.
  Ask for one, then push: the grains pour into the most rose-like places.
- **Maths:**
  - The crescent: components on a hexagonal grid of spacing 0.036 inside the
    disc of radius 0.62 at the origin and outside the disc of radius 0.52
    centred at `(0.26, 0.12)`; weight 1 each; `S0` the same. Colour: pale
    silver `(0.78, 0.86, 1.0)`.
  - Unconditional: the union of both mixtures, each picture's weights scaled
    to total 1/2. Conditional on the rose: the rose mixture alone (dust
    included).
  - Guided score: `s_g = s_c + w (s_c - s_u)` = `(1 + w) s_c - w s_u`.
    `w = -1` is unconditional, `w = 0` the true conditional.
  - Bead: `w = -1 + 8 q^2`, default `q = 0.354` (`w = 0`).
  - Atlas as Refocus (Heun, 48 slices), drift `-beta/2 (x + s_g)`. Put all
    components in one texture (two rows, or 2048 wide) with a flag per row
    for the picture; one loop computes both scores. Re-solve on the bead's
    release with the kit's `resolve`: the atlas refills from dusk, and the
    spark's `lim` holds it back, which the reader sees as the picture
    re-forming. Show the previous picture until the new solve passes `p`.
  - Colour: after each solve, one GPU pass writes per mote which picture's
    clean density is higher at its final position (rose: `glass()`,
    crescent: silver).
  - A tap on the sky (or `C`) swaps which picture is asked for.
- **The spark:** Refocus's, scrubbing time.
- **Beats:** at `w = -1` both pictures form, interleaved, grains split
  between them. At `w = 0` only roses, with the full spread of the window.
  Pull `w` up and the window tightens into a few blazing knots far from any
  crescent part, its outer ring and dust thinning: diversity visibly lost.
- **Captions:**
  - start: "Two pictures share one sky."
  - `w <= -0.9` at `p = 1`: "Ask for nothing, and the static makes either."
  - `|w| < 0.1` at `p = 1`: "Ask for the rose, and you get roses, in all their variety."
  - `w >= 3` at `p = 1`: "Push harder, and every grain crowds into the most rose-like places. Sharper, and less varied."
  - after a swap: "Ask for the moon instead."
- **Codex:** "Guidance follows `s_c + w (s_c - s_u)`. At `w = 0` it samples
  the true conditional. Above zero it also pushes away from what the other
  picture explains, which sharpens the result and narrows it: it no longer
  samples any of the pictures' own distributions. Tag: exact."
- **Acceptance** (`--p=1` with `?q=0`, `?q=0.354`, `?q=1`; `--p=0.5 --query=q=0.354`):
  `q=0` shows both pictures; `q=0.354` the rose only; `q=1` a visibly
  narrower, brighter, knotted rose; frames differ clearly.
- **Out of scope:** classifier guidance, negative prompts, text.

---

## D5 `training-objective`: Many ways back

- **File:** `sketches/divine/diffusion/training-objective.html`. **Tag:** exact.
- **Idea:** pick a point in the static; every point of the picture could have
  sent its grain there along its own ray of noise. The network sees only the
  landing point and must guess the ray. Its best guess is the average ray,
  and the spread of the others is a loss it can never lose.
- **Maths:**
  - Fix `lambda = 0.5` (`a^2 = sigmoid(0.5)`), `?lambda=` overrides.
  - Data: 4,096 clean points `x0_j` (the first 4,096 of `x0Tex`).
  - For the probe point `x`, each data point's ray of noise is
    `e_j = (x - a x0_j) / s`. Its weight is the posterior
    `pi_j ∝ exp(-|x - a x0_j|^2 / (2 s^2))` (each data point is a delta, so
    the kernel is `N(a x0_j, s^2 I)`).
  - The best guess is `ebar = sum pi_j e_j`; the loss of any guess `ehat` is
    `L(ehat) = sum pi_j |e_j - ehat|^2 = |ehat - ebar|^2 + F`, with the floor
    `F = sum pi_j |e_j - ebar|^2`.
- **What is drawn:**
  - the static at `lambda` (D1's formula, 65k motes), dimmed to 30%;
  - the rays: a line from `a x0_j` to `x` for each data point (4,096 lines),
    brightness `pi_j / max pi`, colour `glass(x0_j)`;
  - the probe `x`: a small fixed star, draggable (second handle, free 2D);
  - the guess: the spark is the **tail** of an arrow of light ending at `x`;
    the arrow is `s ehat`, so the tail sits at `x - s ehat`;
  - the loss as a ring of light around the tail, radius `s sqrt(L)` world
    units; it can shrink to radius `s sqrt(F)` and no further, and pulses
    once when the guess reaches within 2% of the floor.
- **The spark:** free 2D. The hook's `set(p)` places the tail on the line
  from `x - s (ebar + (1.2, 0.8))` (`p = 0`) to `x - s ebar` (`p = 1`).
  Default probe `x = (0.42, 0.18)` (between petals).
- **Beats:** pull the arrow; the ring shrinks toward the average ray and
  stops at the floor; hold on the floor ring with the rays all around it.
- **Captions:**
  - start: "Pick a point in the static."
  - rays visible: "Every point of the picture could have sent its grain here, along its own ray of noise."
  - first drag of the arrow: "The network sees only where the grain landed. It must guess the ray."
  - at the floor: "Its best guess is the average ray. The others still miss it: that spread is a loss it can never lose."
- **Codex:** "Training asks the network to predict the noise `e` from the
  noisy point. The best possible answer is the average of the rays that
  could have led there, `E[e | x]`, and the loss that remains is their
  spread. A loss that will not reach zero is not a failure. Tag: exact."
- **Acceptance** (`--p=0,0.5,1`): the ring is largest at `p=0` and smallest at
  `p=1`; at `p=1` it is visibly not a point; the rays are visible fanning
  into `x`.
- **Out of scope:** a trained network, a loss curve, other parameterisations
  (velocity or `x0` prediction; the codex may mention them in one sentence).
