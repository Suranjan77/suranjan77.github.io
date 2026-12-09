# Part V · Deep learning: Plates XXIII–XXIX

Designs, 9 December 2026. Conventions in [README.md](README.md). Pigment:
`PIGMENT["deep-learning"]`. Networks are drawn as engraved diagrams: nodes are
small ruled circles, edges swelling lines whose **weight is |w|**; the sign is the
wash (positive: the track wash; negative: the quieter second wash). Training runs
in the browser on tiny networks, seeded, so every state is reproducible.

---

## PL. XXIII · universal-approximation

Title `BUILT FROM HINGES.`

**Idea.** Each ReLU is a **hinge**: a straight line with one kink. Adding hinges
bends a ruled line, kink by kink, until it follows any curve.

- **Fig. 2 · The fit** (centre). Target curve dashed; the network's output as a
  heavy swelling line; each hinge's kink marked by a small engraved notch on the
  x axis; the gap between output and target hatched (the error).
- **Fig. 1 · The network** (left). 1 → n → 1, n growing with the state.
- **Fig. 3 · One hinge** (roundel, leader to a kink). Two straight pieces meeting.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the target* | the curve, a flat line output | How many kinks would you need? |
| II | *one hinge* | n = 1 | Find what one hinge can draw |
| III | *three* | n = 3, hand-placed kinks | Find where the kinks went |
| IV | *eight* | pulling III → IV adds hinges one by one to 8 | Watch the error shrink |
| V | *learning* | gradient descent moves the eight kinks (pull = epochs 0 → 2,000) | Watch the kinks slide to where the curve bends |
| VI | *thirty-two* | n = 32 trained | Find any error left |

Honesty: **exact** (trained in the page, seeded).

---

## PL. XXIV · backpropagation

Title `BACKPROPAGATION.`

**Idea.** A 2-2-1 network learning XOR. Forward, the values are written in the
nodes; backward, each edge's blame ∂L/∂w is written under it and the edge is
**burnished and re-cut** to its new weight. Over epochs the plane of Fig. 1 splits
into the XOR pattern.

- **Fig. 2 · The network** (centre). Inputs, hidden, output; edge weight = line
  weight, sign = wash; forward values in the nodes; gradients in italic under the
  edges during II–III.
- **Fig. 1 · The plane** (left). The four XOR points (marks) and the network's
  output as graded hatching with the 0.5 contour cut.
- **Fig. 3 · One edge** (roundel). ∂L/∂w = δ · a, the two factors written.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *forward* | one input (1, 0); values cut left to right | Follow the input to the output |
| II | *the loss* | the loss written at the output | Read how wrong the output is |
| III | *backward* | gradients cut right to left | Find the edge with the most blame |
| IV | *one update* | weights re-cut after one step | Find which edges grew |
| V | *training* | pulling IV → V runs 0 → 3,000 epochs | Watch the plane split |
| VI | *XOR solved* | final; all four points correct | Check all four corners |

Honesty: **exact**.

---

## PL. XXV · convolutions

Title `CONVOLUTION.`

**Idea.** A small **stamp** of nine numbers is pressed at every place in an
engraved picture; where it fits the pattern it prints dark. The output is a new
line engraving of the same scene showing only edges.

- **Fig. 2 · Picture and print** (centre). Left half: a 32 × 32 picture (the facade
  from Plate X, `facade()`) as a line engraving; the stamp's 3 × 3 window ruled on
  it. Right half: the output map engraved the same way, filled up to the stamp's
  current position.
- **Fig. 1 · The stamp** (left). The 3 × 3 weights as an engraved table.
- **Fig. 3 · One press** (roundel, leader to the window). Nine products and their
  sum.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the picture* | no output | Find the vertical edges by eye |
| II | *sliding* | pulling I → II slides the stamp across all positions | Watch the print appear |
| III | *edges* | the vertical-edge output complete | Compare the print with the edges you found |
| IV | *other stamps* | turn buttons: vertical, horizontal, blur, sharpen | Find the stamp that blurs |
| V | *stride two* | stride 2 with padding 1: a half-size print | Find what stride two throws away |
| VI | *stacked* | 2 × 2 max pool, then a second layer; the roundel shows the receptive field as nested squares | Count the pixels one output sees |

Honesty: **exact**.

---

## PL. XXVI · rnn-lstm

Title `REMEMBERING.`

**Idea.** A network **unrolled** across a sentence, cell by cell. The gradient
sent back through time is drawn as a line whose weight is its norm, and it thins
to a hair. The LSTM adds a ruled conveyor along the top that carries it unchanged.

- **Fig. 2 · Unrolled** (centre). Twelve cells left to right under the words of a
  sentence; hidden state arrows between them; backward gradient as a swelling line
  under the cells, weight ∝ norm (log scale written).
- **Fig. 1 · Gradient against distance** (left). Norm vs steps back, log scale.
- **Fig. 3 · One cell** (roundel). Plain RNN cell, or LSTM cell with its three
  gates drawn as hinged gates (open/closed).

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *unrolled* | forward states | Follow the first word's state to the end |
| II | *backward* | gradient from the last word back; it thins | Find where the gradient becomes a hair |
| III | *too strong* | weight scale 1.5: it swells instead | Find the scale where it explodes |
| IV | *the conveyor* | burnished and re-cut as LSTM: the cell-state rule along the top | Compare the gradient along the conveyor |
| V | *forget* | swap (`F`) the forget gate open/closed | Close the forget gate and watch the memory cut |
| VI | *long sentence* | pulling V → VI grows the sentence to 40 words | Find how far each network remembers |

Honesty: **exact** (gradients computed on random weights; the codex says the cells
are untrained).

---

## PL. XXVII · residuals-and-normalisation

Title `A HUNDRED LAYERS.`

**Idea.** A deep network seen as a **profile**: each of 100 layers a vertical
stroke whose length is the spread of its activations. Without help the profile
dies away or blows up; with a skip and a norm it stays level.

- **Fig. 2 · The profile** (centre). 100 strokes left to right (activations,
  above a baseline) and below them 100 strokes for the gradient (mirrored).
  Log scale; out-of-range strokes clipped with a small arrowhead.
- **Fig. 1 · One block** (left). Diagram: x → layer → add → norm, the skip drawn
  as an arched line.
- **Fig. 3 · The skip** (roundel, leader to one layer). The add: x plus F(x).

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *plain, small weights* | scale 0.8: dies | Find the layer where the signal is gone |
| II | *plain, large weights* | scale 1.3: explodes | Find where it blows up |
| III | *the right scale* | pulling II → III moves the scale; the profile tilts | Find the one scale that stays level |
| IV | *with a skip* | residuals on, scale 0.8 | Compare the profile with state I |
| V | *with a norm* | LayerNorm on, scale 1.3 | Compare with state II |
| VI | *deeper* | both on; turn buttons: depth 10, 50, 100, 200 | Find a depth where it fails |

Honesty: **exact** (random networks, statistics over 256 inputs).

---

## PL. XXVIII · autoencoders-vae

Title `A MAP OF EVERYTHING.`

**Idea.** A **latent atlas**: every training shape is a point on a two-dimensional
map; a probe anywhere is decoded and drawn in the roundel. A plain autoencoder's
map has holes; a VAE's map is continuous.

- **Fig. 2 · The atlas** (centre). Encoded points as stipple, regions by class with
  their names in italic (circle, square, triangle, cross). VAE: each point is a
  small stippled ellipse (its posterior). A probe with a leader.
- **Fig. 1 · A walk** (left). Eight decoded shapes along a straight line across
  the map.
- **Fig. 3 · Decoded** (roundel). The shape decoded at the probe, engraved.

Data and decoder: **real trained models**: `public/data/ae.json` and `vae.json` (a plain autoencoder and a VAE trained on a family of drawn shapes parameterised by `aRange` and `phiRange`; see the lesson's existing `model.ts` for how the weights are loaded and run). Use them; do not hand-build a stand-in. The atlas regions are named by the shape parameter, not by invented classes.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the atlas* | plain AE map | Find the empty places on the map |
| II | *inside* | probe in a cluster: a clean shape | Read what lives here |
| III | *a hole* | probe in a gap: a broken shape | Find a place that decodes to nonsense |
| IV | *the VAE* | burnished and re-cut: the blobs overlap | Look for the holes now |
| V | *between* | pulling IV → V moves the probe from circle to square | Watch the shape change |
| VI | *the walk* | Fig. 1's strip complete | Find the in-between shapes |

Honesty: **exact** for these trained networks (the codex gives their size and training).

---

## PL. XXIX · gans

Title `TWO PLAYERS.`

**Idea.** One dimension, two players: the real data as stipple, the generator's
density as a swelling line, the discriminator's belief as a cut contour hovering
over them. Training is a duel of states.

- **Fig. 2 · The duel** (centre). Data stipple on the axis; G density hatched under
  its curve; D(x) ∈ [0, 1] as a ruled curve above with 0.5 dashed.
- **Fig. 1 · Losses** (left). Both losses against step.
- **Fig. 3 · One point** (roundel). D at one x, and the gradient G gets from it.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the start* | G far from the data | Find where D is sure |
| II | *D learns* | D trained, G fixed | Read D's verdict on G |
| III | *G moves* | pulling II → III runs training | Watch G slide towards the data |
| IV | *balance* | D ≈ ½ everywhere | Find any place D can still tell |
| V | *two modes* | burnished and re-cut: data with two modes; G collapses on one | Find the mode G forgot |
| VI | *restart* | turn buttons: three seeds | Find a seed that covers both modes |

Data: `public/data/gan-good.json` and `gan-collapse.json` hold real training checkpoints (see the lesson's `model.ts`); the pull steps through checkpoints instead of training in the page. VI becomes a swap (`S`) between the good and the collapsing run.

Honesty: **exact** (recorded checkpoints of real 1-D training runs).
