# Plate XXXII: reverse sampling

9 December 2026; approved and built the same day. The second plate, converted early so `src/viz/divine/` can be
deleted (next-steps §2.2). Desktop first: one landscape layout. Judged against
[plates-direction.md](plates-direction.md); built like the matrices plate
([first-plate.md](first-plate.md)): `PlateStage` + `PlateMargin`, a pure tested
`checks.ts`, the lesson's `prompt`/`claim` as the only source of text.

## The idea in one line

Static turns into a picture: thousands of grains of **stipple** (the plate's
mark for uncertainty) run backwards along the score until they lie on the
tracery of a **rose window**, and the window exists only as where the grains
landed. Then the reader takes the steps away and watches the window smear into
its own average.

## Lettering

Running head `PART VI · DIFFUSION MODELS` left, `PL. XXXII.` right; title
`REVERSE SAMPLING.`; italic subtitle *How does static turn into a picture?*

## Figures (landscape, 1920 × 1080 world)

- **Fig. 1 · The pattern** (left margin, small). The data: the rose window
  engraved once in line and hatching (two rings, twelve petals, twelve
  roundels; the oculus inside the inner ring is empty). It never changes. It is what "home" means.
- **Fig. 2 · The grains** (centre, large). About 4,000 stipple dots, finer where
  they crowd. No line is drawn here: the window appears only as stipple density.
  When the grains arrive, a **verdigris wash blooms** on the panes (the event the
  plate teaches). Under the figure, a tally in small capitals: *rings · petals ·
  roundels · glass*, each with its share of the grains against the pattern's own
  share (in brackets).
- **Fig. 3 · One grain, magnified** (right roundel, with a leader to one grain).
  That grain's whole path from static to home. The exact flow (and DDIM) is a
  single swelling line; DDPM is a **broken, wandering line** (the grammar's
  uncertainty). One dot per step marks where the sampler stopped to re-guess.

## The pull: six states on the ruler

| State | Name | The figure | The challenge (caption) |
| --- | --- | --- | --- |
| I | *the static* | Grains are a Gaussian cloud; Fig. 3 shows a dot | Look at the static: nothing in it says *window* |
| II | *half way* | Pulled continuously from I: the noise level falls as the mark moves, the grains drift; the window is there, out of focus | Stop half way and find the window already in the blur |
| III | *home* | Exact probability-flow ODE: the window is cut in stipple; the wash blooms | Pull all the way home: nothing was added, the static was always heading here |
| IV | *one step* | Burnished and re-cut: the whole journey in one jump lands every grain on its best guess, the average of where it might go; the window collapses to a blur | Read the tally: the grains landed between the panes |
| V | *eight steps* | Re-cut with eight re-guesses; the panes come back | Find how few steps bring the petals back |
| VI | *fresh noise* | DDPM, 34 steps: fresh noise each step; Fig. 3's path wanders and breaks; the tally still matches the pattern | Switch the sampler (D, or the button) and check the proportions hold |

From I to III the mark is the noise level itself (precomputed flow, read at the
mark). Past III each station is a different sampler, so moving between them
**burnishes and re-cuts** the figure (a plate verb) instead of morphing it.

A button and the `D` key switch DDIM ⇄ DDPM in states V and VI (the matrices
plate's swap pattern). `[` `]` move one step count down/up within IV–VI.

## Live notes (script marginalia)

- Resting between I and III: *the window is already there, out of focus*.
- In IV, reading the tally: *most grains landed between the panes*.
- Switching to DDPM: *a different path, the same window*.

## Honesty

Codex tag **exact**: the score is the exact score of the window's noisy
mixture, so every blur on the plate comes from the sampler's step size, not
from a learned network. The window is a mixture of small Gaussians; the schedule
is the cosine schedule.

## What goes

`src/viz/divine/` (DivineCanvas, DivineStage, host, kit), the reverse-sampling
`mount.js`, `form.ts`, the `.divine-*` rules in `site.css`. `PlateStage`'s
imports of `createScope` and `DivineHost` move into `src/viz/plate/` (the type
becomes `StageHost`).

## As built

- **Data and samplers.** 3,000 points on the tracery, 4,000 grains of
  untruncated Gaussian static (truncating it starved the outer ring). `flow.js`
  solves the exact flow (72 Heun steps) and the DDIM and DDPM samplers in four
  worker slices (fixed, so DDPM's noise is the same on every machine). Measured
  tallies: the exact flow gives 47/44/10 against the pattern's 47/43/10; one step
  puts 100% on the glass (every grain on the data mean, in the empty oculus);
  DDIM puts 29% on the glass at 8 steps, 14% at 13 and 1% at 34; DDPM puts 1% at 34.
- **Half way.** The noise level falls as `(1 − u)⁴` from I to III, so station II
  sits at t ≈ 0.06. Checked against the true noisy marginal: the window does not
  show through until σ ≈ 0.1, so with a linear mapping II was a featureless disc.
- **Fig. 3.** The exact flow is one swelling line with no stops. The samplers add
  a dot for each step, and DDPM's line is broken. At IV an engraved note points to
  the single point where every grain landed.
- **Controls.** − and + (or `[` and `]`) change the step count at IV–VI. The DDIM ⇄
  DDPM button (or `D`) works at V and VI.
