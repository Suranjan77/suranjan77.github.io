# Deep learning: The Dive (N1 to N7)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. N1 to N5 depend only on K0 and train what they need in the page.
N6 and N7 also depend on X1 (trained models from [data.md](data.md#x1)).

## The world

Depth is a descent. Each layer is a deeper water column in which the data is
re-described. **Dusk:** the kit sky's night at the surface, turning to deep
water (`(0.004, 0.006, 0.03)` to `(0.0, 0.002, 0.012)`) as a scene goes
deeper. **Arrival:** violet, linear RGB `(0.42, 0.33, 1.06)`. Light that
flows forward is warm white; blame (gradients) is violet. Kit glow defaults;
65,536 motes on a laptop, 36,864 on a phone, unless a card says otherwise.

In-page training is deterministic: weights initialised from `mulberry(seed)`
(Glorot uniform), full-batch, fixed step counts, plain JS in a Web Worker,
`ready` waits for it.

---

## N1 `universal-approximation`: The ribbon

- **File:** `deep-learning/universal-approximation.html`. **Tag:** exact.
- **Idea:** a ribbon of light and a skyline it must match. It can bend only
  at hinges, each hinge one neuron. Give it more hinges and it bends where it
  must.
- **Maths:** target `g(x) = 0.5 sin(3x) + 0.3 exp(-20 (x - 0.4)^2)` on
  [-1, 1]. Model `f(x) = c + sum_{j=1..m} a_j ReLU(s_j (x - b_j))`. Fit by
  Adam (learning rate 0.01, 1,500 steps) on 200 evenly spaced points, for
  each `m = 1 .. 40`, warm-starting `m` from `m - 1` plus one new hinge at the
  point of largest error (`a` small, `s = ±1` toward the error). Precompute
  all 40 fits.
- **Layout:** the skyline a faint pale line; the ribbon 50,000 motes along
  `f` with a thickness of 0.02, coral-violet; each hinge a bright knot at
  `(b_j, f(b_j))`, its brightness `|a_j s_j|`. The rest: dust.
- **The spark:** `m = 1 + round(39 p)` (vertical track); between values the
  ribbon springs from one fit to the next.
- **Beats:** each added hinge appears with a small flash where the error was
  largest; hold when the ribbon locks on (max error under 0.02).
- **Captions:**
  - start: "A ribbon of light, and the skyline it must match."
  - `m >= 2`: "It can bend only at hinges. Each hinge is one neuron."
  - `m >= 6`: "Give it more hinges, and it bends where it must."
  - locked on: "With enough hinges, any shape. That is all the theorem promises: enough, not how many."
- **Codex:** "A one-hidden-layer ReLU network is a sum of hinges, so it is
  piecewise linear; with enough hinges it approximates any continuous
  function on an interval as closely as asked. Tag: exact."
- **Acceptance** (`--p=0,0.15,1`): one hinge; a rough fit; a close fit.
- **Out of scope:** depth versus width, other activations.

---

## N2 `backpropagation`: Blame goes upstream, then the dive (flagship)

- **File:** `deep-learning/backpropagation.html`. **Tag:** exact.
- **Idea:** a river delta is the network. Light flows down to the sea, the
  answer. Where the answer is wrong, a tide of blame rises back up the same
  channels, and each channel widens or narrows by what flowed in times the
  tide that came back. Then, with a second net, dive through the layers as a
  knot of two spirals unties.
- **Maths, scene 1:** net 2 → 3 → 3 → 1, tanh hidden, sigmoid output,
  cross-entropy loss, on XOR (four examples, inputs ±1). Full-batch gradient
  descent, learning rate 0.5, 400 steps, seed `mulberry(2)` (if it fails to
  learn, try seeds 3, 4, ... and report the one used). Record weights,
  activations and deltas for every step. Exact gradients:
  `delta_L = yhat - y`; `delta_l = (W_{l+1}^T delta_{l+1}) ⊙ (1 - a_l^2)`;
  `dW_l = delta_l a_{l-1}^T`.
- **Maths, scene 2 (the dive):** net 2 → 16 → 16 → 16 → 2, tanh, softmax
  cross-entropy, on two interleaved spirals (400 points: class `c` at
  `r = t`, angle `3π t + c π`, `t` uniform in [0.05, 1], plus `N(0, 0.02^2)`),
  Adam 0.01, 4,000 steps (in the worker). Layer views: the 65,536-point grid
  over [-1, 1]² pushed through the layers; each hidden layer projected to 2D
  by its top two principal components (signs fixed so each projection's
  covariance with the previous layer's view is positive); the output layer
  shown by its two logits.
- **Layout, scene 1:** the delta from top to bottom: inputs as two springs,
  hidden pools, the sea at the bottom. Channels are bands of motes, width
  `∝ |w|`, warm for positive and cool for negative. Forward flow: particles
  stream down each channel, brightness `∝ |w a|`. Backward tide: violet
  particles flow up, brightness `∝ |delta|`. All four XOR examples cycle,
  1.5 s each.
- **Layout, scene 2:** the plane's points coloured by their true class
  (coral and cyan), seen from above; the camera descends; at each layer the
  points sit at that layer's projection; between layers they interpolate.
  The water darkens with depth.
- **The spark:** scene 1: training step `round(400 p)` (vertical track).
  Scene 2 (`D`, or the end of training, or `?scene=dive`): depth
  `p` from the input (0) to the output (1) across the four layers.
- **Beats:** scene 1: early, the tide is broad and strong; as it learns, it
  thins to a trickle. Scene 2: the knot is the anticipation; the layer where
  the spirals part is the moment; hold on the final straight cut.
- **Captions:**
  - start: "A river delta. Light flows down its channels to an answer at the sea."
  - first scrub: "Where the answer is wrong, a tide of blame rises back up the same channels."
  - after 100 steps: "Each channel widens or narrows by what flowed in, times the tide that came back."
  - learned (loss under 0.05): "It has learned. Now dive."
  - dive start: "Two spirals, knotted together. Each layer re-describes the plane."
  - dive end: "By the last layer a straight line parts them. Learning made the knot untie."
- **Codex:** "Backpropagation computes every weight's share of the blame
  with one backward pass: `delta_l = (W_{l+1}^T delta_{l+1}) ⊙ f'(z_l)` and
  `dL/dW_l = delta_l a_{l-1}^T`. A deep network is a sequence of
  re-descriptions; training finds one in which the classes are linearly
  separable. Tag: exact."
- **Acceptance** (`--p=0,0.5,1` and `--p=0,0.5,1 --query=scene=dive`): the
  delta with visible channels and a strong tide at `0`, thinner at `1`;
  the dive frames: tangled spirals, partially separated, two clean groups.
- **Out of scope:** optimisers beyond the named, numbers on screen.

---

## N3 `convolutions`: The searchlight

- **File:** `deep-learning/convolutions.html`. **Tag:** exact.
- **Idea:** a city at night from above and one searchlight with a fixed
  shape. Wherever it points, it measures how much the city below looks like
  its shape, and paints that behind it. The same lamp everywhere.
- **Maths:** city image `I`: 256 × 256, procedural from `mulberry(256)`:
  streets on a grid with jitter, building blocks with lit windows in
  vertical and horizontal stripes, a river. Kernel `K` 7 × 7: a vertical-edge
  detector (Sobel extended: columns `(-1, -2, 0, 2, 1)` padded... use
  `K[r][c] = (c - 3) exp(-((c - 3)^2 + (r - 3)^2) / 8)`, normalised to unit L1).
  Feature map `F = ReLU(I ⋆ K)` (cross-correlation, valid region padded with
  zeros). Gradient of one output pixel `F[u][v]` with respect to `K` is the
  input patch under it (where `F > 0`).
- **Layout:** the city as 65,536 motes (one per pixel), dim warm. The
  searchlight a soft-edged square beam the kernel's size (scaled up 3× for
  visibility, a lens circle around it showing the kernel's weights as a 7×7
  pattern of light and dark). Behind the beam, as it sweeps, the city's
  motes recolour to the feature map in violet-white.
- **The spark:** the searchlight's position (free 2D). When idle 3 s, the
  beam sweeps in raster order across the city (4 s per sweep). `P` (or a
  long press) at a feature pixel takes one gradient step on `K` toward the
  patch (`K += 0.3 patch / |patch|`, renormalised), and the lens shows the
  kernel change; `R` resets it. `set(p)`: the sweep's progress.
- **Beats:** the facades lighting up all over the city as the sweep passes
  is the moment; hold on the completed map.
- **Captions:**
  - start: "A city at night, and one searchlight with a fixed shape."
  - first move: "Wherever it points, it measures how much the city below looks like its shape."
  - half swept: "The same lamp, everywhere. That is a convolution."
  - complete: "This shape finds every upright edge in the city."
  - after `P`: "Ask one spot to be brighter, and the lamp's shape tilts toward what was under it. That is its gradient."
- **Codex:** "A convolutional layer slides one small kernel over the whole
  input and records the match at each place (cross-correlation). Sharing the
  kernel makes the response the same everywhere. Stacking layers widens what
  each output sees. Tag: exact."
- **Acceptance** (`--p=0,0.5,1`): city only; half the city as a feature map;
  the whole map with vertical edges bright.
- **Out of scope:** stacked layers on screen, pooling, multiple channels.

---

## N4 `rnn-lstm`: The infinity room

- **File:** `deep-learning/rnn-lstm.html`. **Tag:** analogue.
- **Idea:** two mirrors facing; each bounce passes on a share `r` of the
  light. Below one, the far reflections fade into the dark, and so does any
  lesson from far back; above one, they blow out. A lantern on a protected
  rail carries its light unchanged.
- **Maths:** reflection `k = 0 .. 60` has brightness `r^k`. A gradient
  sent back from step 60 to step 0 is scaled by `r^60` (the same factor).
  The gated path: forget gate 1, so the cell's factor per step is 1.
- **Layout:** a corridor of reflections in one-point perspective receding to
  the vanishing point; each reflection a lantern made of 1,000 motes
  (61,000 total), scaled by perspective; brightness `r^k`, clipped by the
  kit's tone map (so `r > 1` blows out to white). The lantern rail (`G`
  toggles): a second row of lanterns along a lit rail, all at brightness 1,
  violet.
- **The spark:** `r = 0.5 + 0.7 p` (vertical track, 0.5 to 1.2); the
  keyboard's notch at exactly 1. `set(p)` as usual; `?gate=1`.
- **Beats:** at `r = 0.9` the corridor fades by the 20th reflection: hold.
  At `r = 1` exactly, even; above, a blinding far end.
- **Captions:**
  - start: "Two mirrors, facing. Each bounce passes on a share of the light."
  - `r < 0.95`: "Less than all of it, and the far reflections fade into the dark. So does any lesson from far back."
  - `r > 1.05`: "More than all of it, and they blow out."
  - `|r - 1| < 0.01`: "Only exactly one keeps the corridor even, and nothing holds a number exactly."
  - gate on: "So build a protected path: a lantern on a rail that carries its light unchanged. That is the cell of an LSTM."
- **Codex:** "A recurrent network multiplies by (roughly) the same factor at
  every step, so signals and gradients shrink or grow like `r^t`. The LSTM's
  cell state is updated additively with a forget gate near one, so it
  carries information and gradients across many steps. The mirrors are an
  analogue: the same arithmetic, not the network itself. Tag: analogue."
- **Acceptance** (`--p=0.57,0.714,1` and `--p=0.57 --query=gate=1`): a
  fading corridor (`r = 0.9`); an even corridor (`r = 1`); a blown-out far
  end; the gate row even while the corridor fades.
- **Out of scope:** gates other than the forget gate, sequences of data.

---

## N5 `residuals-and-normalisation`: The beacon chain

- **File:** `deep-learning/residuals-and-normalisation.html`. **Tag:** analogue.
- **Idea:** fifty hilltop beacons relay a signal, each passing on a little
  less than it received; by the last hill it is a speck, and so is the pull
  back. Add a line that carries the signal past every beacon, each beacon
  adding only its small correction, and the signal and the pull both arrive.
- **Maths:** plain chain `x_{l+1} = g x_l`, so `x_50 = g^50 x_0` and the
  backward factor is `g^50`. Residual chain `x_{l+1} = x_l + 0.1 (g - 1) x_l`,
  factor `(1 + 0.1 (g - 1))^50`. Normalisation (`N`): each station shows
  `x_l / |x_l|` (always 1), and the codex says what that hides.
  At `g = 0.9`: plain 0.0052, residual 0.605.
- **Layout:** fifty beacons on hills receding to the horizon (a winding
  valley in perspective), each a fire of 1,000 motes, brightness `x_l`; the
  bypass (`B` toggles) a thin violet line of light running past them all,
  with the residual chain's values on the fires. The pull back: a violet
  pulse travelling from the last beacon to the first, its brightness the
  running backward factor.
- **The spark:** `g = 0.5 + 1.0 p` (vertical track; 0.5 to 1.5), notch at
  0.9 and 1. `set(p)`; `?bypass=1`.
- **Beats:** without the bypass at `g = 0.9`, the last beacon a speck: hold.
  Switch the bypass: the far fires bloom.
- **Captions:**
  - start: "Fifty beacons pass a signal down a valley."
  - `g < 0.95`: "Each passes on a little less than it received. By the last hill, a speck. The pull back from the end is a speck too."
  - bypass on: "Add a line that carries the signal past every beacon. Each beacon only adds its small correction."
  - bypass on, `g < 0.95`: "Now the signal and the pull both arrive: a residual connection."
  - `g > 1.1`, no bypass: "Pass on a little more each time, and it blows out."
- **Codex:** "Deep stacks multiply many factors, so signals and gradients
  vanish or explode. A residual connection `x + f(x)` makes each factor
  `1 + f'`, close to one when the correction is small; normalisation rescales
  each layer's activity. The beacons are an analogue of that arithmetic.
  Tag: analogue."
- **Acceptance** (`--p=0.4` with and without `?bypass=1`; `--p=1`): the far
  beacons dark without the bypass, lit with it; blown out at `g = 1.5`.
- **Out of scope:** batch versus layer norm details, attention.

---

## N6 `autoencoders-vae`: The hourglass

- **File:** `deep-learning/autoencoders-vae.html`. **Tag:** exact (the gaps
  are typical, not guaranteed; the codex says so). **Depends on X1.**
- **Idea:** every shape here is made from two hidden numbers. Squeeze each
  through a waist of two numbers and rebuild it. The waist is a plate: walk
  across it and the rebuilt shape morphs. The ordinary plate has dark gaps,
  where the rebuilt shape is mush; the variational plate was taught to have
  none.
- **Data and models:** from X1: `ae.json` and `vae.json` (decoder weights,
  the training set's 2D codes), the 24×24 shape generator's description.
  Decoding runs in the page (a small MLP in JS, or in a shader).
- **Layout:** left: the plate, a disc of the latent space ([-3, 3]²) where
  the training codes glow as 3,000 points with a soft density glow (a
  kernel density, bandwidth 0.15), so gaps are dark; right: the decoded
  24 × 24 shape, each pixel a cluster of 100 motes (57,600 motes), violet
  light. On a phone, the plate above, the shape below.
- **The spark:** the latent point on the plate (free 2D). `V` (or a tap on
  the plate's frame) swaps between the ordinary and the variational models;
  the plate cross-fades. `set(p)`: walks the point along a fixed line
  across the plate from `(-2.5, -1)` to `(2.5, 1)`; `?model=vae`.
- **Beats:** walking into a dark gap on the ordinary plate: the shape turns
  to mush: hold. On the variational plate the same walk never fails.
- **Captions:**
  - start: "Every shape here is made from two hidden numbers."
  - after 3 s: "Squeeze each through a waist of two numbers, and rebuild it."
  - first move: "The waist is a plate. Walk across it."
  - ordinary, in a gap (density under 5% of its max): "Here the plate is dark. Nothing was ever encoded here, and the rebuilt shape is mush."
  - variational: "This plate was taught to leave no gaps. Walk anywhere."
- **Codex:** "An autoencoder learns to compress and rebuild; nothing makes
  its codes fill the space, so decoding between them typically fails. A
  variational autoencoder adds a KL term that pulls the codes toward a
  standard normal, so the plate is typically continuous and every point
  decodes to a plausible shape. Tag: exact (trained models, shipped as
  checked)."
- **Acceptance** (`--p=0,0.5,1` for each model): the plate's glow differs
  between models; the decoded shape is a clean shape at points inside the
  glow and mush in at least one ordinary-model frame.
- **Out of scope:** training on screen, the encoder's internals.

---

## N7 `gans`: The duel

- **File:** `deep-learning/gans.html`. **Tag:** exact. **Depends on X1.**
- **Idea:** a forger and a detective learning together. The forger's points
  try to pass as real; the detective's glow marks what looks fake. In one
  run the forger finds one place the detective trusts and puts everything
  there; in another, the forgeries cover every real cluster.
- **Data:** from X1: `gan-collapse.json` and `gan-good.json`: the real data
  (eight Gaussians on a ring), 200 checkpoints of 4,096 generated points
  from fixed latent samples, and the discriminator's output on a 64 × 64
  grid per checkpoint.
- **Layout:** real points as amber motes (4,096, each a cluster of 6); forged
  points as violet motes (4,096 × 8); the detective's field as a faint glow,
  cool where it believes "real" and warm where "fake". No other characters:
  the two clouds and the field are the duel.
- **The spark:** training time, checkpoint `199 p` (vertical track),
  interpolating between checkpoints. `R` swaps the run; `?run=collapse|good`.
- **Beats:** collapse run: the forged cloud piles into one blazing knot,
  hops between clusters: hold on the knot. Good run: the field evens out.
- **Captions:**
  - start: "A forger and a detective, learning together."
  - after 3 s: "The forger's points try to pass as real. The detective's glow marks what looks fake."
  - collapse run, late: "The forger found one place the detective trusts, and put everything there."
  - good run, late: "When neither can improve, the forgeries cover every real cluster, and the glow is even."
- **Codex:** "A GAN trains a generator to fool a discriminator and the
  discriminator to catch it. At the ideal equilibrium the generated
  distribution matches the data; in practice training can collapse onto a
  few modes. Both runs here are real training runs with fixed seeds. Tag:
  exact."
- **Acceptance** (`--p=0,0.5,1` for each run): the collapse run at `1` shows
  forged points concentrated on one or two clusters; the good run at `1`
  covers all eight.
- **Out of scope:** Wasserstein GANs, image GANs.
