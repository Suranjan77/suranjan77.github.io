# R — Final Review: Eight Worlds (`sketches/divine/`)

Date: 2026-12-06  
Status: **PASS (51 / 51 packages verified, all fix lists closed)**

> A record of the review as run on 6 December 2026, on Windows. Since then the per-package reports it summarises have been removed (they are in git history), and the data scripts moved from `sketches/divine/data/` to `scripts/data/`, writing to `public/data/divine/`.

---

## 1. Clean-Server & Multi-Device Verification Summary

Every visual page (`52` HTML files: `index.html`, `refocus.html`, `refocus-kit.html`, `kit/example.html`, `home.html`, `atlas.html`, and all `46` chapters across the 8 worlds) and every data pipeline (`X1`–`X3`) was verified from a clean HTTP server (`sketches/divine/tools/serve.mjs` on ephemeral localhost ports) driving headless Chrome on the hardware GPU (`ANGLE (AMD, AMD Radeon(TM) 8060S Graphics, Direct3D11 vs_5_0 ps_5_0)`, WebGL 2 + `EXT_color_buffer_float: true`):

- **Clean-server 52-page sweep (`verify_all_52.mjs` + slice suites `R1`–`R4`):** **52 / 52 PASS** (`exit 0`, `window.sketch.ready === true`, **0 console errors/warnings**, **0 `pageerror`s**, **0 failed or 4xx/5xx HTTP requests**).
- **Refocus kit parity (`diff.mjs` with `?still`):** **0.0000 MAD** in every RGBA channel and **0.0000% pixels differing by > 8** across all 8 desktop (`1280×800`) and mobile (`780×1688`) frames (`p = 0, 0.55, 0.75, 1`), re-verified after final `kit/` refinements.
- **Link & asset integrity:** **51 / 51** `<a href>` links on `index.html` and **47 / 47** links on `atlas.html` returned HTTP `200` with zero `404`s.
- **Viewports & interactions tested:**
  - **Laptop (`1280×800`):** 60 fps VSync-locked (`5.5–18.0 ms` rAF cadence with `?fast` off); slow and fast pointer drags across full spark/bead ranges; hover threads/vectors; keyboard (`Arrows`, `Shift+Arrows`, `Home`, `End`, `Space`/`Enter`, `[`/`]`, `{`/`}`, `?` opening `#codex` and `Escape` closing it).
  - **Phone (`390×844`, `isMobile: true`, `hasTouch: true`, DPR capped at `1.5`):** Verified `36,864` (or world-specified mobile) mote counts, portrait layouts, and bottom-15% `#cap` clearance across all 46 chapters plus `home.html` and `atlas.html`.
  - **Projector (`1920×1080`):** Verified on every world's flagship (`D3`, `L3`, `C6`, `O4`, `P5`, `M6`, `N2`, `T5`) and `home.html`.
  - **Reduced motion & deterministic stills:** Verified `prefers-reduced-motion: reduce` (no spring overshoot, cuts between held states, grain/drift off) and `?still` across all worlds.
- **Data `--check` suites:**
  - `node sketches/divine/data/train/nn.mjs --check` -> exit `0` (`maxRelErr <= 2.53e-6`)
  - `node sketches/divine/data/train/ae.mjs --check` -> exit `0` (`blobMush`: VAE `0` < AE `0.5278`)
  - `node sketches/divine/data/train/gan.mjs --check` -> exit `0` (`collapse` `1/8` modes vs `good` `8/8` modes)
  - `node sketches/divine/data/train/charlm.mjs --check` -> exit `0` (`30` checkpoints, loss `3.548 -> 0.850`)
  - `node sketches/divine/data/build-glove.mjs --check` -> exit `0` (`king - man + woman` -> `queen`, cosine `0.8524`)
  - `sketches/divine/data/.venv/Scripts/python.exe -I sketches/divine/data/x3/build_x3.py --check` -> exit `0` (exact layer-12 `lm_head` match `< 1e-5`, attention rows sum to `1.0`)

---

## 2. Cross-World Distinctness Check (Rule 5)

All eight worlds share the Refocus emotional arc (shared midnight dusk `#04050d`, spring-weighted spark protagonist, authored beat + hold, ACES bloom/halation/grain, dusk-to-dawn colour script) while remaining visually unmistakable at a single glance:

1. **Diffusion — *The Hour Before Dawn* (`D1`–`D5`, rose-gold / magenta dawn):** Stained-glass rose window resolving out of atmospheric bokeh fog along exact probability-flow/DDIM trajectories.
2. **Linear Algebra — *The Glass Sky* (`L1`–`L5`, cyan `(0.07, 0.71, 0.77)`):** Crisp geometric optics and 100k starfields—perspective desert solar panels, top-down city flood norms, open-hand constellation sky turns, power-iteration spines, and outer-product plaid stripes with 64 singular-value lamps.
3. **Calculus — *The Observatory* (`C1`–`C6`, lime `(0.62, 0.73, 0.06)`):** Kinetic motion, brass-like concentric clockwork orrery couplings, underwater paraxial caustic nets, Taylor agreement islands, and three-colour optimiser smoke streams down shoreline mountains.
4. **Optimisation — *The Fireflies' Mountain* (`O1`–`O4`, emerald `(0.20, 0.75, 0.36)` & blackbody forge):** Topographic 12-well nocturnal mountain probed by fog-of-war lanterns, multi-hued plankton populations, banking firefly murmurations, and blackbody white-to-crimson annealing metal.
5. **Probability — *The Long Exposure* (`P1`–`P5`, amber `(1.05, 0.49, 0.10)`):** Coastal night photography—horizontal-to-vertical inverse-CDF light rain, hillside lantern censuses, 100,000 cathedral candles with live exposure strips, dyadic code trees, and asymmetric Cauchy sea likelihood plates.
6. **Classical ML — *The Gallery* (`M1`–`M6`, coral `(1.06, 0.25, 0.26)`):** Compositional plane partitions—coiled vertical least-squares springs, 1,000-world Legendre braids, leaded Voronoi glass, 3D lifted paraboloid SVM margins, and 1,000-tree Mondrian watercolour sunsets.
7. **Deep Learning — *The Dive* (`N1`–`N7`, abyssal indigo to violet `(0.42, 0.33, 1.06)`):** Subsurface bioluminescent descent—hinged ribbons, XOR river deltas & untangling 2D spiral manifolds, sweeping city searchlights, Kusama infinity-mirror corridors, 50-hilltop beacon chains, latent hourglass plates, and ring-Gaussian GAN duels.
8. **Large Language Models — *The Library of Light* (`T1`–`T8`, periwinkle `(0.14, 0.52, 1.05)`):** Luminous italic serif script condensing from dust—fusing BPE capsules, 3D GloVe word galaxies, rainbow-lamp attention skylines, 8-speed RoPE clock columns, a 12-bay Gothic logit-lens cathedral nave, checkpoint text metamorphosis, 50,281-node weeping-willow continuation gardens, and RLHF wind-tethered kites.

No two worlds—and no two chapters—read alike; no redesigns for sameness are required.

---

## 3. Fixes Applied & Verified During Package R

Eleven chapters and three `kit/` edge cases received targeted fixes during Final Review and were re-verified to exit `0` on desktop and `--mobile`:

- **`kit/page.js`, `kit/atlas.js`, `kit/spark.js`:** Preserved live getter descriptors on `opts.extra` (`Object.getOwnPropertyDescriptors`), injected default `data:,` favicon link, fixed `atlas.resolve()` `wasDone` ordering when growing slice counts, added `{`/`}` Shift+bracket handling + `onUp` callback on `createBead`, clamped `axis: 'xy'` arrow keys to `[minX..maxX, minY..maxY]`, and narrowed secondary-bead pointer capture width (`min(56, 0.12 * W)`). Re-verified `0.0000` MAD Refocus parity.
- **`D1` (`forward-noising.html`):** Applied Lead-approved monotonic schedule warp `t = (1 - p)^2.85` to both linear and cosine schedules so `p = 0.7` preserves softening coloured 12-petal panes while `p = 0.45` dissolves them and `p = 0.5` retains clear cosine-vs-linear separation; raised spark `y0` (`0.785` phone / `0.82` desktop) above `#cap`.
- **`D4` (`guidance.html`):** Eliminated left-petal silver bleed under conditional rose guidance (`w >= -0.05`), matched outer ambient dust (`r > 1.03`) across unconditional/conditional mixtures so `w = 7` (`q = 1`) thins outer dust and concentrates motes into blazing rose knots, and rendered the left bead post-`glow.finish` to remove dotted radial ray echoes.
- **`L1` (`vectors-and-dot-product.html`):** Clamped `ArrowUp`/`ArrowDown` sun elevation strictly inside sky bounds `[0.03, 0.23]` and synced `spark.pT` with `pElev` so `Space` autoplay never jumps.
- **`C2` (`gradients.html`) & `C6` (`gradient-descent-optimisers.html`):** Raised vertical spark `y0` (`0.79` phone / `0.825` desktop) so `p = 0` clears `#cap` cleanly on mobile and desktop.
- **`C4` (`jacobians.html`):** Applied Lead-approved stone ripple constants (`amplitude = 0.058`, Gaussian variance `0.30`) so `p = 0.3` (`?still`) produces a clear concentric caustic ring on both desktop and phone.
- **`O3` (`particle-swarm.html`):** Reduced `bloom` (`0.42 -> 0.13`), `halation` (`0.10 -> 0`), and low-`p` firefly flux so the 32,768 fireflies sparkle against a deep midnight-indigo sky instead of washing it grey-brown; raised `y0` above `#cap`.
- **`O4` (`simulated-annealing.html`):** Raised `y0` (`0.79` / `0.825`) above `#cap` at `p = 0` and increased `fade` (`0.85 -> 0.96`) so the `p = 1` center spark dissolves cleanly in favour of the crimson global-minimum valley.
- **`P5` (`maximum-likelihood.html`):** Expanded `plateP` mid-likelihood amber dynamic range + subtle iso-likelihood contours, attenuated overlapping spark/lamp glare at `(maxA, maxB)`, and removed the wavy `uHor` upper-sea shelf upon reveal.
- **`M4` (`support-vector-machines.html`):** Enlarged lit support vector houses (`17 * uUnit * s`) with saturated low-blue amber-gold (`vec3(1.0, 0.46, 0.02)`), dark rim, and outer gold ring so ACES tone mapping keeps them vividly gold on the bright road edge.
- **`N4` (`rnn-lstm.html`):** Fixed foreground lantern focus (`foc = 0.94` near `k = 0`) and `1/z^2` perspective crowding compensation so `r = 1.0` (`p = 0.714`) renders a genuinely even infinity corridor, `r = 0.9` fades smoothly from bright foreground lanterns, `r = 1.2` blows out the receding end without blinding `k = 0..2`, and mobile `?gate=1` clears the right-edge spark.
- **`T3` (`self-attention.html`):** Fixed `/\W/` regex so `.` scales legibly, moved word labels below the lamp skyline on delicate staggered stalks completely clear of upward attention arcs and lamp halos, added `canvas.focus({ preventScroll: true })` on beam clicks, and cited `(MIT licence)` in `#codex`.

---

## 4. Per-Package Verdict & Codex Audit Table

| ID | File(s) | Codex Tag | Harness | Final Verdict | Notes & Settled Lead Decisions |
| --- | --- | --- | --- | --- | --- |
| **K0** | `kit/*.js`, `refocus-kit.html`, `kit/example.html`, `index.html`, `tools/diff.mjs` | `exact` | 0 | **PASS** | `0.0000` MAD parity across all 8 desktop/mobile frames; `18.43 KiB` gzipped (`44.36 KiB` raw ratified). |
| **X1** | `data/train/{nn,ae,gan,charlm}.mjs`, `data/{ae,vae,gan-*,charlm}.json` | data | 0 | **PASS** | Grad checks `< 3e-6`. Ratified `blobMush` (`0` vs `0.528`), asymmetric collapse LR (`2e-3 / 2e-4`, seed `5`), and `5.24 MiB` base64 binary GAN size. |
| **X2** | `data/build-glove.mjs`, `data/glove-3k.{bin,json}` | data | 0 | **PASS** | PDDL licence recorded; `queen` nearest to `king - man + woman` (`0.8524`). |
| **X3** | `data/x3/build_x3.py`, `data/gpt2-{attention,lens,tree}.json` | data | 0 | **PASS** | MIT licence recorded; `ln_f` layer-12 rule verified (`< 1e-5`); ratified probability-pruned depth-5/6 `50,281`-node tree (`1.43 MB < 2 MB`). |
| **D1** | `diffusion/forward-noising.html` | `exact` | 0 | **PASS** | Fixed in R (`t = (1-p)^2.85` warp + `y0` clearance); `p=0.7` softening petals & `sched=cos` contrast verified. |
| **D2** | `diffusion/score-and-denoising.html` | `exact` | 0 | **PASS** | Ratified per-petal sector `paneWeights` sum for `split` caption trigger (`K=1008` components). |
| **D3** | `diffusion/reverse-sampling.html` *(Flagship)* | `exact` | 0 | **PASS** | Verified on laptop, phone, and `1920×1080` projector; `n=1` orb, `n=8` smear, `n=∞` parity, and `D` DDPM hold. |
| **D4** | `diffusion/guidance.html` | `exact` | 0 | **PASS** | Fixed in R (pure conditional palette, matched outer dust so `w=7` knots rose & thins ring, post-glow bead). |
| **D5** | `diffusion/training-objective.html` | `exact` | 0 | **PASS** | 4,096 stained-glass rays + loss ring contracting cleanly to non-zero floor `s sqrt(F)`. |
| **L1** | `linear-algebra/vectors-and-dot-product.html` | `exact` | 0 | **PASS** | Fixed in R (keyboard sky bounds & `Space` sync). Exact unoccluded `max(0, n·l)` & `20.8%` trig horizon ratified. |
| **L2** | `linear-algebra/norms-and-projections.html` | `exact` (`king's moves`: `analogue`) | 0 | **PASS** | Circle, diamond (`L1` axis-corner sparsity), and square floods + canal projections crisp on desktop & phone. |
| **L3** | `linear-algebra/matrices-as-transformations.html` *(Flagship)* | `exact` | 0 | **PASS** | Verified on laptop, phone, and `1920×1080` projector; 100k stars, 21-star hand, 1–5 pin solver, Sky 2/3 collapse. Ratified `<= 0.012` det threshold. |
| **L4** | `linear-algebra/eigenvectors.html` | `exact` | 0 | **PASS** | 100k stars + 6,000 analytic trails collapsing onto `30°` spine; `V` complex vortex verified. |
| **L5** | `linear-algebra/svd-low-rank.html` | `exact` | 0 | **PASS** | Web Worker `256×256` Jacobi SVD (`~694 ms`), rank-1 plaid to `k=64` window + 64 singular-value lamps. |
| **C1** | `calculus/derivatives.html` | `exact` | 0 | **PASS** | Tangent-tilted spark blade, turning-point level holds, crisp jump break at kink `x = 0.7`. |
| **C2** | `calculus/gradients.html` | `exact` | 0 | **PASS** | Fixed in R (`y0` clearance); `fwidth` lime shorelines + Heun gradient-flow valleys + orthogonal hover threads. |
| **C3** | `calculus/chain-rule-computational-graphs.html` | `exact` | 0 | **PASS** | 4-ring variable-ratio orrery, dark slack coupling at `p = 0.5`, outward `B` back-pull pulse `dt4/dt1`. |
| **C4** | `calculus/jacobians.html` | `exact (small angles)` | 0 | **PASS** | Fixed in R (`0.058` / `0.30` stone ripple); bright underwater caustic fold web + clear central ring at `p = 0.3`. |
| **C5** | `calculus/taylor-and-curvature.html` | `exact` | 0 | **PASS** | Lime agreement island, warm PD vs cool saddle bowl contours, `N`/`Enter` Newton jump. Symmetric `y0=0.5` path ratified. |
| **C6** | `calculus/gradient-descent-optimisers.html` *(Flagship)* | `exact` | 0 | **PASS** | Fixed in R (`y0` clearance). Verified on laptop, phone, and `1920×1080` projector across Ravine, Rosenbrock, and `G` gusts. |
| **O1** | `optimisation/landscapes-and-local-search.html` | `exact` | 0 | **PASS** | 60 fog-of-war lanterns, white/green/gold searcher replay, full reveal + global min `(-0.3216, -0.4878)`. |
| **O2** | `optimisation/genetic-algorithm.html` | `exact` | 0 | **PASS** | Premature single-hue collapse at `p = 0.1` vs multi-hue spread at `p = 0.9`; 24-tile founder ground colour ratified. |
| **O3** | `optimisation/particle-swarm.html` | `exact` | 0 | **PASS** | Fixed in R (deep midnight sky bloom/halation + `y0` clearance + exact global min recorded). |
| **O4** | `optimisation/simulated-annealing.html` *(Flagship)* | `exact` (blackbody: `analogue`) | 0 | **PASS** | Fixed in R (`y0` clearance + `fade: 0.96`). Verified on laptop, phone, and `1920×1080` projector; clear slow vs `?quench=1` valley contrast. |
| **P1** | `probability/distributions-and-sampling.html` | `exact` | 0 | **PASS** | 50k horizontal-to-vertical inverse-CDF photon drops + paintable density brush + developing 64-bin exposure. |
| **P2** | `probability/bayes-rule.html` | `exact` | 0 | **PASS** | Scene 1 auto-exposed 10/990 lanterns (`9.2%` -> `50.3%` on `T`); Scene 2 coin posterior peaking at `200/300 = 66.7%` ratified. |
| **P3** | `probability/lln-and-clt.html` | `exact` | 0 | **PASS** | Bit-exact JS/GLSL PCG hash across 100k candles (`60k` phone; `0.9 * NMAX` caption trigger ratified) + calm strip + normal bell. |
| **P4** | `probability/entropy-cross-entropy-kl.html` | `exact` | 0 | **PASS** | Exact dyadic Kraft trees sinking smoothly to `H = 1.984375` bits (`|mean - H| < 0.1` window tolerance ratified). |
| **P5** | `probability/maximum-likelihood.html` *(Flagship)* | `exact` | 0 | **PASS** | Fixed in R (glowing 2D Cauchy sea likelihood plate + contours, diverging white sample-mean tick, smooth upper horizon). Verified on `1920×1080` projector. |
| **M1** | `classical-ml/regression.html` | `exact` | 0 | **PASS** | Coiled vertical least-squares springs, `H` Huber cap, outlier star 40 drag, settled ghost line (`--settle=3500` noted). |
| **M2** | `classical-ml/bias-variance-overfitting.html` | `exact` | 0 | **PASS** | 1,000-world Legendre polynomial braid (`d = 0..15`), bias offset to frayed high-variance fibres. |
| **M3** | `classical-ml/k-nearest-neighbours.html` | `exact` | 0 | **PASS** | 60 draggable leads, leaded `k=1` Voronoi panes, frosted borders, honest 3-way near-tie wash at `k=59`. |
| **M4** | `classical-ml/support-vector-machines.html` | `exact` | 0 | **PASS** | Fixed in R (vivid saturated gold support houses on widest road); SMO dual QP + 3D `(x, y, x^2+y^2)` paraboloid lift stellar. |
| **M5** | `classical-ml/decision-trees.html` | `exact` | 0 | **PASS** | Exact BFS CART Gini cuts (`S = 39`) on shared `K = 2` `gallery(240, 3)` data; Mondrian rooms on cream ground. |
| **M6** | `classical-ml/random-forests.html` *(Flagship)* | `exact` | 0 | **PASS** | Verified on laptop, phone, and `1920×1080` projector; 1,000 bootstrap trees melting into watercolour sunset with pale uncertainty bands. |
| **N1** | `deep-learning/universal-approximation.html` | `exact` | 0 | **PASS** | Web Worker warm-started 1–40 ReLU hinges locking onto target skyline (`lockM = 39` ratified). |
| **N2** | `deep-learning/backpropagation.html` *(Flagship)* | `exact` | 0 | **PASS** | Verified on laptop, phone, and `1920×1080` projector; XOR river delta + 4-layer spiral untangling (`seed = 4`) to linear logit cut. |
| **N3** | `deep-learning/convolutions.html` | `exact` | 0 | **PASS** | Sweeping 7×7 vertical-edge searchlight lens over procedural night city + `P` single-patch kernel gradient step. |
| **N4** | `deep-learning/rnn-lstm.html` | `analogue` | 0 | **PASS** | Fixed in R (crisp foreground lanterns, compensated `r=1.0` even corridor, `r=1.2` tunnel blowout, mobile `?gate=1` violet rail clearance). |
| **N5** | `deep-learning/residuals-and-normalisation.html` | `analogue` | 0 | **PASS** | 50 receding hilltop beacons (`0.9^50 = 0.0052` vs bypass `0.605`), backward violet pulse, `N` normalisation toggle + codex note. |
| **N6** | `deep-learning/autoencoders-vae.html` | `exact` | 0 | **PASS** | Side-by-side (stacked on phone) latent KDE plate + live `2->128->576` superformula decoder showing AE gap mush vs continuous VAE ring. |
| **N7** | `deep-learning/gans.html` | `exact` | 0 | **PASS** | 200-checkpoint interpolated 2D GAN runs contrasting single-mode collapse knot against 8-mode ring equilibrium. |
| **T1** | `llms/tokenisation-bpe.html` | `exact` | 0 | **PASS** | 2,000 real curriculum BPE merges (`bpe-merges.json`); `"eigenvector"` whole vs unseen `"glimmerwrought"` in 8 warm-gold pieces. |
| **T2** | `llms/embeddings.html` | `exact` | 0 | **PASS** | 3,000-word 3D GloVe galaxy (`PDDL` cited), 50D cosine true neighbours, dimmed 3D look-alikes, `king - man + woman -> queen` parallelogram. |
| **T3** | `llms/self-attention.html` | `exact` | 0 | **PASS** | Fixed in R (labels cleanly staggered below skyline, crisp `.` scaling, beam-click focus, GPT-2 MIT licence in `#codex`; `--p=0.727` checks `it -> lighthouse` `0.776`). |
| **T4** | `llms/multi-head-positional.html` | `exact` | 0 | **PASS** | 12 words × 8 geometric RoPE clocks, sliding query glow, `Shift`+drag / `M` whole-sentence translation invariance. |
| **T5** | `llms/transformer-block.html` *(Flagship)* | `exact` | 0 | **PASS** | Verified on laptop, phone, and `1920×1080` projector; 12-bay Gothic lancet nave lit by GPT-2 `writeNorms`, wall logit-lens words, rose altar birth. |
| **T6** | `llms/next-token-training.html` | `exact` (plot: `plain`) | 0 | **PASS** | 30 `charlm.json` checkpoints dissolving from random noise through first word `"out"` to curriculum phrases + log-log loss curve. |
| **T7** | `llms/sampling-and-decoding.html` | `exact` | 0 | **PASS** | 50,281-node GPT-2 continuation canopy, temperature fog + top-`p` nucleus bead, `mulberry(77)` lantern traces, `G` greedy loop coil. |
| **T8** | `llms/rlhf.html` | `exact` | 0 | **PASS** | 1,600-tuft reward meadow, `grad r` wind streaks, catenary KL tether `beta = 10^(1-3p)` snapping to `(0.85, -0.85)` reward-hacking corner. |
| **H1** | `home.html`, `atlas.html` | `exact` / `plain` | 0 | **PASS** | Verified on laptop, phone, and `1920×1080` projector; 8 world-coloured pearl doors + 4 gold axis pearls on `home.html`; 8-cloud spring zoom/pan `atlas.html` with 47/47 live links. |

---

## 5. Next Step (Post-Review Integration Decision)

Per [worlds.md](../../docs/worlds.md) section 2.1, all standalone worlds, chapters, data pipelines, Home, Atlas, and Gallery under `sketches/divine/` are complete and verified (`src/` untouched). To browse everything locally:

```powershell
node sketches/divine/tools/serve.mjs
```

Then open `http://localhost:8123/sketches/divine/home.html` (front door), `http://localhost:8123/sketches/divine/atlas.html` (eight-world sky), or `http://localhost:8123/sketches/divine/` (full gallery index).
