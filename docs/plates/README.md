# Plate designs

One design per lesson. A build agent turns a design into a plate with
[the build brief](../build-tasks/plate-build-brief.md). Finished plates to copy from:
matrices (`src/viz/linear-algebra/matrices-as-transformations/`), vectors
(`vectors-and-dot-product/`, the simplest 2D one), reverse sampling
(`src/viz/diffusion/reverse-sampling/`, stipple, washes, samplers).

## Numbering (decided 9 December 2026)

Plates are numbered straight through, in Part order. This replaces the hero
numbers (matrices was XXII, attention XLI); the engraved `PL.` and every design
follow this table.

| Part | Track | Plates |
| --- | --- | --- |
| I | Probability | I distributions · II Bayes · III LLN and CLT · IV entropy · V maximum likelihood |
| II | Linear algebra | VI vectors · VII norms · VIII matrices · IX eigenvectors · X SVD |
| III | Calculus | XI derivatives · XII gradients · XIII chain rule · XIV Jacobians · XV Taylor · XVI optimisers |
| IV | Classical machine learning | XVII regression · XVIII bias–variance · XIX k-NN · XX SVM · XXI trees · XXII forests |
| V | Deep learning | XXIII universal approximation · XXIV backprop · XXV convolutions · XXVI RNN/LSTM · XXVII residuals · XXVIII VAE · XXIX GANs |
| VI | Diffusion models | XXX forward noising · XXXI score · XXXII reverse sampling · XXXIII guidance · XXXIV training objective |
| VII | Language models | XXXV tokenisation · XXXVI embeddings · XXXVII self-attention · XXXVIII heads and position · XXXIX transformer block · XL next-token training · XLI decoding · XLII RLHF |
| VIII | Optimisation and search | XLIII local search · XLIV genetic algorithm · XLV particle swarm · XLVI annealing |

Running head: `<TRACK IN CAPITALS>` left, nothing at right (changed 10 Dec: no
`PART <n> ·` and no `PL. <n>.`). The plate numbers above are internal ids only and
never shown to readers ([plates-direction.md](../plates-direction.md) §11).
Pigments (the track's wash): `PIGMENT[<track>]` in `src/viz/plate/sheet.js`.

## Conventions every design assumes (so the designs don't repeat them)

- World 1920 × 1080, desktop landscape only. Running head, title in capitals with
  a full stop, italic subtitle = the lesson's question.
- **Fig. 1** small in the left margin (centre about (330, 420)); **Fig. 2** large
  in the centre (about (900, 520)); **Fig. 3** a roundel at (1565, 470), radius
  185, joined by a leader to the detail it magnifies; the ruler of six stations
  at y ≈ 918 from x 560 to 1340; the bottom-left corner (110–520 × 740–960) is
  kept free for the equations (`host.legend`).
- Six states. Between stations the figure follows the mark continuously where the
  design says "pulling"; otherwise arriving burnishes the figure and re-cuts it.
- Turn buttons (`.plate-turns`, keys `[` `]`) when a state has a discrete choice;
  a swap button (`.plate-swap`, key named in the design) for a two-way switch.
- **Checks** default: state N is met by resting at station N. A design lists only
  the states that need more.
- Each step's `prompt` is the challenge in the design's table; write `observe`
  and `claim` from the state's description; `codex` is three paragraphs ending
  with the honesty sentence.
- The **copy pass**: no light, beam, lamp, lens, glow, star, comet, constellation,
  crystal, observatory, cosmos, galaxy, amphitheatre, spotlight words anywhere in
  the lesson object. **And** (10 Dec) no plate or engraving words anywhere a reader
  sees, including canvas text and notes. The designs below use plate, state,
  station, mark, ruler, ink, wash, roundel and burnish/re-cut as working words, so
  translate them with the table in [plates-direction.md](../plates-direction.md) §11.
- Tone is hatching or stipple; colour is the wash only on what the plate
  teaches; nothing fades, slides or pops.

## Files

- Part II: `pl-xx-vectors.md` (now PL. VI), `pl-xxi-norms.md` (VII),
  `pl-xxiii-eigenvectors.md` (IX), `pl-xxiv-svd.md` (X). Their `PL.` numbers in the
  lettering are superseded by the table above.
- `part-1-probability.md`, `part-3-calculus.md`, `part-4-classical-ml.md`,
  `part-5-deep-learning.md`, `part-6-diffusion.md`, `part-7-language-models.md`,
  `part-8-optimisation.md`: one section per plate.
