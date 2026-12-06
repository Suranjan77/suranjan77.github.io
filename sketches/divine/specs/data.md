# Data packages (X1 to X3)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) first. These
packages make the real data that some chapters show. They write only under
`sketches/divine/data/`. Every script is plain Node (ES modules, no
dependencies), deterministic from its seeds, and re-runnable:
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

**GloVe word vectors, cut down.** **Blocked: needs the user's OK to download**
`glove.6B.zip` (about 822 MB) from Stanford NLP. Unblocks T2.

- Once allowed: download into a fresh empty directory outside the repo
  (the scratchpad), read only `glove.6B.50d.txt`, check the licence text
  (Open Data Commons Public Domain Dedication and License) and quote its
  name in the report.
- Keep the 3,000 most frequent words that are alphabetic and at least two
  letters (the file is in frequency order), plus `king`, `queen`, `man`,
  `woman` if not already in.
- Write `data/glove-3k.bin` (Float32, 3,000 × 50, L2-normalised),
  `data/glove-3k.json` (the words, and the 3D projection by the top three
  principal components, computed in the script).
- `--check`: the nearest word to `king - man + woman` (excluding the three)
  is printed; cosine of `king` and `queen` printed.

## X3

**Real model data: attention, logit lens, continuations.** **Blocked: needs
the user's decision on tooling.** Unblocks T3, T5 and T7.

Running GPT-2 small (124M parameters, OpenAI's MIT-style licence: check the
text) needs either Python with `torch` and `transformers` installed, or
`@huggingface/transformers` (Transformers.js) in Node with the ONNX weights
(which must expose attentions and hidden states). Both are installs and a
download of about 500 MB. The user chooses; the agent does not install
anything until then.

Outputs, once unblocked:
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
