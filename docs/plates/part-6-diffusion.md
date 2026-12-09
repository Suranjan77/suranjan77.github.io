# Part VI · Diffusion models: Plates XXX, XXXI, XXXIII, XXXIV

Designs, 9 December 2026. Conventions in [README.md](README.md). Plate XXXII
(reverse sampling) is built: **reuse its rose window** (`window.ts`), grains,
stipple, verdigris wash and exact solver (`flow.js`) so the Part reads as one
story about the same window.

---

## PL. XXX · forward-noising

Title `ADDING NOISE.`

**Idea.** The window from Plate XXXII, **dissolved**: the same 4,000 grains start
on the tracery and are carried into static as t rises. Every grain obeys one line
of arithmetic, x_t = α_t x₀ + σ_t ε, drawn for one grain as two arrows.

- **Fig. 2 · The grains** (centre). Stipple at time t; the wash on the panes fades
  only by burnishing (never alpha).
- **Fig. 1 · A picture, noised** (left). The facade (`facade()` from Plate X) as a
  line engraving with noise added at the same t.
- **Fig. 3 · The schedule** (roundel). α_t and σ_t against t (cosine schedule), or
  SNR on a log scale in V.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the window* | t = 0 | Look at the window before any noise |
| II | *a little* | pulling I → II: t to 0.2 | Find the detail that goes first |
| III | *half* | t = 0.5 | Find the window in the blur |
| IV | *static* | t = 1 | Look for any trace of the window |
| V | *two schedules* | swap (`S`) linear ⇄ cosine; the roundel shows SNR | Find where the linear schedule wastes steps |
| VI | *one jump* | one grain: x₀, the arrows α x₀ and σ ε, and x_t | Check the grain lands where the arrows say |

Honesty: **exact**.

---

## PL. XXXI · score-and-denoising

Title `THE WAY BACK.`

**Idea.** The **score** drawn as hachures: short strokes pointing back towards the
data, heavier where the pull is strong. At high noise every hachure points to the
centre; as noise falls they turn towards the tracery.

- **Fig. 2 · The field** (centre). Hachures on a 40 × 40 lattice over the window's
  noisy density at σ; the window faintly as stipple.
- **Fig. 1 · The best guess** (left). A noisy sample, its denoised guess (the
  softmax-weighted average of the data, from `flow.js`), and a leader between.
- **Fig. 3 · The posterior** (roundel, leader to the sample). The data points the
  guess averages, stippled by weight.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *much noise* | σ = 1.5 | Find where the hachures point |
| II | *less* | pulling I → II lowers σ to 0.3 | Watch the hachures turn |
| III | *little* | σ = 0.05: hachures point to the tracery | Find a hachure that points to a petal |
| IV | *a sample* | a noisy grain and its guess | Read where the guess lands |
| V | *an average* | the roundel's weights | Find why the guess sits between petals |
| VI | *move it* | turn buttons move the sample | Find a place where the guess jumps |

Honesty: **exact**.

---

## PL. XXXIII · guidance

Title `GUIDANCE.`

**Idea.** Two patterns share the data: the rose window and a cross. A label steers
the grains; raising the guidance scale pushes them past the pattern into
over-sharpened heaps.

- **Fig. 2 · The grains** (centre). Stipple sampled with guidance scale w (exact
  conditional and unconditional scores, as in Plate XXXII).
- **Fig. 1 · The two patterns** (left), engraved once.
- **Fig. 3 · Spread** (roundel). Tally: share of grains on the labelled pattern and
  their spread.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *no label* | unconditional: both patterns | Find both patterns |
| II | *a label* | w = 1, label "window" | Find the grains that still land on the cross |
| III | *stronger* | w = 3 | Watch the grains crowd |
| IV | *too strong* | pulling III → IV raises w to 8: grains overshoot the tracery | Find the grains pushed past the panes |
| V | *variety* | tally: spread falls as w rises | Find what guidance costs |
| VI | *the other label* | swap (`S`) the label | Steer to the cross |

Honesty: **exact**.

---

## PL. XXXIV · training-objective

Title `LEARNING TO DENOISE.`

**Idea.** Training as **marks of error**: draw t and ε, noise a point, predict ε,
and cut the gap between prediction and truth as a hatched segment. A thousand
such marks average into the loss, and the learned field converges on the exact
one of Plate XXXI.

- **Fig. 2 · The field** (centre). The learned ε-predictor as hachures over the
  window; the exact field's hachures as hairlines beneath for comparison.
- **Fig. 1 · The loss** (left). Loss against step, engraved.
- **Fig. 3 · One example** (roundel). x₀, ε, x_t, the prediction, the error
  segment hatched.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *one example* | the roundel | Find the error segment |
| II | *many* | a hundred examples as short error marks | Find where the errors are largest |
| III | *untrained* | the learned field at step 0 | Compare it with the exact hairlines |
| IV | *training* | pulling III → IV: steps 0 → 2,000 (a small MLP trained in a worker) | Watch the field line up |
| V | *trained* | step 2,000 | Find where it still disagrees |
| VI | *weighting* | swap (`S`) uniform t ⇄ SNR weighting; the roundel shows the weight curve | Find which noise levels each weighting favours |

Honesty: **approximate** (a small network; the codex gives its size and steps).
