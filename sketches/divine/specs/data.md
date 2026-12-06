# Data packages (X1 to X3)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) first. These
packages make the real data that some chapters show. They write only under
`sketches/divine/data/`. Every script is plain Node (ES modules, no
dependencies) except X3's, which are Python in the prepared environment;
all are deterministic from their seeds and re-runnable:
`node sketches/divine/data/<script>.mjs` regenerates its outputs exactly.
Each output file is under 2 MB unless stated. The self-check for a data
package is its own `--check` mode (below) instead of screenshots.

## X1

**Node training toolkit and the small trained models.** Depends on nothing.
Unblocks N6, N7 and T6.

- `data/train/nn.mjs`: a minimal dense-network library: `Float64Array`
  matrices, layers (dense, tanh, ReLU, sigmoid, softmax), MSE and
  cross-entropy losses, exact backward passes, Adam, Glorot init from
  `mulberry`, gradient checking by finite differences (`checkGrad`).
- `data/train/ae.mjs` → `data/ae.json` and `data/vae.json`:
  - shapes: 24 × 24 images of a superformula ring, `r(th) = 0.55 (1 + A cos(5 (th - phi)))`
    drawn as an anti-aliased line of width 1.5 px, with factors `A` uniform
    in [0, 0.45] and `phi` uniform in [0, 2π/5); 6,000 training images from
    `mulberry(66)`;
  - autoencoder 576 → 128 → 2 → 128 → 576 (tanh, sigmoid output, binary
    cross-entropy), Adam 1e-3, 40 epochs, batch 64;
  - VAE with the same shapes (encoder outputs mean and log-variance;
    reparameterised; loss = reconstruction + KL), same training;
  - outputs per model: decoder weights (rounded to 4 significant figures),
    the 2D codes (means) of 3,000 training images, the reconstruction loss,
    and for the plate: the fraction of a 64 × 64 grid over [-3, 3]² whose
    decoded image is "mush" (its maximum pixel under 0.5). The VAE's
    fraction must be lower than the autoencoder's; if not, change the seed
    and report.
- `data/train/gan.mjs` → `data/gan-collapse.json`, `data/gan-good.json`:
  - real data: 8 Gaussians on a ring of radius 1, standard deviation 0.05;
  - generator 2 → 64 → 64 → 2 (ReLU), discriminator 2 → 64 → 64 → 1
    (ReLU, sigmoid), non-saturating loss, Adam (learning rate 1e-3,
    betas 0.5, 0.999), batch 256, 4,000 steps;
  - search seeds 1 to 40 and keep the first run that collapses (at the end,
    over 80% of generated points within 0.3 of at most two modes) and the
    first that covers (every mode holds at least 6% of generated points);
    report the seeds;
  - record 200 checkpoints (every 20 steps): 4,096 generated points from a
    fixed latent sample (rounded to 3 decimals), and the discriminator on a
    64 × 64 grid over [-1.6, 1.6]² (as bytes, 0 to 255).
- `data/train/charlm.mjs` → `data/charlm.json`:
  - corpus: the string literals of `src/content/curriculum/lessons/*.ts`
    (as in T1), lower-cased, characters outside `a-z`, space and basic
    punctuation mapped to space;
  - model: an MLP language model (Bengio style): context 12 characters,
    embedding 16, hidden 256 tanh, softmax over the alphabet; Adam 2e-3,
    batch 128, 30,000 steps;
  - 30 checkpoints at log-spaced steps from 1 to 30,000; at each, 240
    characters sampled at temperature 0.8 from the prompt "the " with
    `mulberry(1)`, and the training loss (moving average).
- `--check` for each script: rerun the gradient check on a tiny net (max
  relative error under 1e-5), confirm the output files parse and have the
  stated shapes, print the stated statistics.
- Report: seeds used, losses, file sizes, run times.

## X2

**GloVe word vectors, cut down.** Ready: the user allowed the download on
6 December 2026, and it is done. Unblocks T2.

- The source is already on disk, git-ignored:
  `sketches/divine/data/.cache/glove/glove.6B.zip` (862,182,613 bytes, from
  `https://downloads.cs.stanford.edu/nlp/data/glove.6B.zip`; the
  `nlp.stanford.edu` host did not answer; SHA-256
  `617afb2fe6cbd085c235baf7a465b96f4112bd7f7ccb2b2cbd649fed9cbcf2fb`) and the
  extracted `glove.6B.50d.txt` beside it (171,350,079 bytes, 400,000 lines,
  one word and 50 floats per line, space-separated, in frequency order:
  `the`, `,`, `.` first). Do not download it again. If it is missing, stop
  and report. There is no `unzip` on this machine; Python's `zipfile`
  extracts it.
- Checked on the raw vectors: cosine of `king` and `queen` 0.784; cosine of
  `king - man + woman` with `queen` 0.861.
- Licence: the GloVe vectors are released under the Open Data Commons Public
  Domain Dedication and License (PDDL) by Stanford NLP; name it in the
  report and in T2's codex.
- Script: `data/build-glove.mjs` (plain Node, streaming the text file line by
  line).
- Keep the 3,000 most frequent words that are alphabetic and at least two
  letters (the file is in frequency order), plus `king`, `queen`, `man`,
  `woman` if not already in.
- Write `data/glove-3k.bin` (Float32, 3,000 × 50, L2-normalised),
  `data/glove-3k.json` (the words, and the 3D projection by the top three
  principal components, computed in the script by power iteration on the
  50 × 50 covariance).
- `--check`: the nearest word to `king - man + woman` (excluding the three)
  is printed; cosine of `king` and `queen` printed.

## X3

**Real model data: attention, logit lens, continuations.** Ready: the
environment is set up. Unblocks T3, T5 and T7.

- **Environment** (already built; do not install anything else):
  `sketches/divine/data/.venv` (git-ignored) with CPU torch 2.15,
  transformers 5.26 and numpy 2.5, pinned in `data/requirements.txt`. Run
  scripts with `sketches/divine/data/.venv/Scripts/python.exe -I <script>`.
  GPT-2 small is in the Hugging Face cache (`~/.cache/huggingface/hub`,
  526 MB, model `openai-community/gpt2`, alias `gpt2`); loading takes about
  15 s on this machine. Set `HF_HUB_DISABLE_SYMLINKS_WARNING=1` to silence a
  harmless Windows warning.
- **Licence:** the model card lists MIT. Name it in the report and in the
  codex of each chapter that uses the data.
- **Load it as** `GPT2LMHeadModel.from_pretrained("gpt2", attn_implementation="eager")`
  (the eager kernel is what returns attention weights) and call it with
  `output_attentions=True, output_hidden_states=True`. There are 12 layers,
  12 heads, and 13 hidden states (the embedding, then one per layer).
- **The logit-lens gotcha, checked:** in this library the last hidden state,
  `hidden_states[12]`, **already has the final layer norm applied**. For
  layers 0 to 11 apply `transformer.ln_f` and then `lm_head`; for layer 12
  apply `lm_head` only. Applying `ln_f` twice corrupts the last layer.
- **Checked facts:** T3's sentence tokenises to
  `The | lighthouse | keeper | said | that | she | would | light | it | at | dusk | .`;
  the head with the largest attention from `it` to `lighthouse` is layer 5,
  head 10, weight 0.776 (layers and heads counted from 0).
- Scripts in Python under `data/x3/` (the one exception to plain Node, since
  the model runs there), each deterministic (`torch.manual_seed(0)`, greedy or
  seeded sampling).

Outputs:
- `data/gpt2-attention.json`: three sentences (T3's first, and two of the
  agent's choosing that show a clear long-range attention), tokens, and for
  each sentence the one head (layer, head) whose attention from the target
  token to its antecedent is largest; that head's full attention matrix.
- `data/gpt2-lens.json`: four prompts; at the last position, after the
  embedding and each of the 12 layers, the top 8 tokens and probabilities
  through the final layer norm and unembedding; the norm of each layer's
  residual write.
- `data/gpt2-tree.json`: two prompts; a tree of next-token distributions to
  depth 6, top 8 children per node with log-probabilities; a greedy
  continuation of 40 tokens.
- `--check`: the logit lens's final layer equals the model's own output
  distribution (top-8 match), attention rows sum to one.
