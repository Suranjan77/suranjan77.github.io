# Large language models: The Library of Light (T1 to T8)

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. Dependencies: T1, T4 and T8 need only K0. T6 needs X1. T2 needs X2.
T3, T5 and T7 need X3. Data packages are in [data.md](data.md).

## The world

Language is light that learns to be written: a library where dust becomes
script. **Dusk:** the kit sky's night, read as the library's dark vault.
**Arrival:** periwinkle, linear RGB `(0.14, 0.52, 1.05)`. Text is drawn in
light: a glyph atlas made at load (a 2D canvas, Refocus's serif, 64 px per
glyph, white on black), sampled by textured quads with additive blending,
or sampled into motes where a card says the dust becomes script. Kit glow
defaults; 65,536 motes on a laptop, 36,864 on a phone, unless a card says
otherwise.

Every chapter that shows a real model's output names the model in its codex.

---

## T1 `tokenisation-bpe`: Dust condenses into words

- **File:** `llms/tokenisation-bpe.html`, data
  `sketches/divine/data/bpe-merges.json`, script
  `sketches/divine/data/build-bpe.mjs`. **Tag:** exact.
- **Idea:** a sentence as fine dust, one grain per letter. Find the most
  common pair of neighbours in a whole library and fuse it, everywhere at
  once. Again and again: the vocabulary grows and the sentence shortens. A
  word the library never saw still shatters into small pieces.
- **Maths:** byte-pair encoding over characters. Corpus: every string
  literal in `src/content/curriculum/lessons/*.ts` (read the files as text,
  extract `"..."` and backtick strings with a simple tokenizer, join with
  newlines; it is the site's own writing, so no download). Pre-split on
  spaces (a space is attached to the start of the next word, as GPT-2 does).
  2,000 merges, ties broken by first occurrence. `build-bpe.mjs` writes
  the merge list and the corpus size; the page applies merges to its
  sentence in the page.
- **The sentence:** "The keeper of the lighthouse wrote of glimmerwrought
  dusk and an eigenvector of dawn." (`glimmerwrought` is not in the corpus:
  check, and report.)
- **Layout:** the sentence across the middle of the screen in glyphs of
  light. At load, 60,000 dust motes drift and condense into the glyphs
  (each mote assigned to a lit pixel of a glyph; 3 s): the establishing
  shot. Tokens: each token's characters sit inside a faint capsule of light;
  when a merge applies, the two capsules slide together and fuse with a
  flash. Below, a single line shows the count of tokens as a row of small
  beads.
- **The spark:** merges applied, `round(2000^p) - 1` (vertical track).
- **Beats:** the fusions everywhere at once at the first merges (`" t"`,
  `"he"`...) are the moment; later, whole words become single beads; the rare
  word stays in pieces: hold on it.
- **Captions:**
  - start: "A sentence, as fine dust: one grain per letter."
  - first merges: "Find the most common pair of neighbours in a whole library, and fuse it everywhere at once."
  - over 50 merges: "Again, and again. The vocabulary grows. The sentence shortens."
  - over 1,000 merges: "A word the library never saw still shatters into small pieces. Nothing is unreadable, only longer."
- **Codex:** "Byte-pair encoding starts from characters and repeatedly
  merges the most frequent adjacent pair in a corpus. Common words become
  single tokens; rare words split into familiar pieces. The corpus here is
  this site's own lessons. Tag: exact."
- **Acceptance** (`--p=0,0.3,0.7,1`): all letters separate; small groups;
  most words whole; the rare word still split at `1`.
- **Out of scope:** byte-level fallback, other tokenizers.

---

## T2 `embeddings`: A galaxy of meaning

- **File:** `llms/embeddings.html`. **Tag:** exact. **Depends on X2.**
- **Idea:** words are stars, neighbours are related, relationships are
  lines of light. The view is a 3D shadow of fifty dimensions, so two stars
  that look close can be dark to each other; the caption owns up to it.
- **Data:** from X2: 3,000 words, their 50-dimensional GloVe vectors
  (normalised), and a 3D projection (the top three principal components of
  the 3,000).
- **Layout:** 3D, perspective, camera orbiting the origin; each word a
  cluster of 20 motes (60,000), dim periwinkle; the 300 most frequent words
  labelled in faint glyphs when near the camera.
- **The spark:** the camera, free 2D drag (orbit: x is yaw, y is pitch).
  Click a word: it lights; its 12 true nearest neighbours by cosine in 50
  dimensions glow and connect to it with lines; words that look close in 3D
  but have cosine under 0.2 dim further. `A` draws the analogy
  `king - man + woman`: the four points and the parallelogram, and the
  nearest word to the result (expected `queen`; report what it is).
  `set(p)`: yaw `360° p`, the word `king` selected.
- **Captions:**
  - start: "Every word is a star. Neighbours mean something alike."
  - first selection: "Light a word, and its true neighbours glow."
  - a dimmed look-alike visible: "This is a shadow of fifty dimensions. Stars that look close here can be far apart."
  - analogy: "Directions mean something too: from man to woman is from king to queen."
- **Codex:** "Word vectors place words so that similar contexts give similar
  vectors; similarity is the cosine of the angle. Offsets can encode
  relations. The vectors are GloVe (Stanford, public-domain dedication),
  cut to 3,000 words. Tag: exact."
- **Acceptance** (`--p=0,0.5`): the galaxy from two angles with `king` and
  its neighbours lit.
- **Out of scope:** training embeddings, contextual embeddings.

---

## T3 `self-attention`: The gaze

- **File:** `llms/self-attention.html`. **Tag:** exact. **Depends on X3.**
- **Idea:** a sentence as a skyline of lamps. Every word has a fixed budget
  of gaze spread over the words before it, by real attention weights from a
  real model; the colour it receives is the mix of what it looks at. Pull
  one beam brighter and the others dim.
- **Data:** from X3: for three sentences, GPT-2 small's attention weights
  for one chosen head per sentence (the head X3 selected), tokens, and
  the layer and head numbers. Sentence 1: "The lighthouse keeper said that
  she would light it at dusk." (`it` attends to `lighthouse`.)
- **Layout:** words as lamps along a gently curved skyline (glyphs above);
  from the selected word, beams of light arc back to every earlier word,
  brightness = weight; the selected lamp's colour = the weighted mix of the
  earlier words' own hues (each word a hue).
- **The spark:** the selected word (horizontal track over the words).
  Dragging up on a beam raises that beam's logit (the score before the
  softmax), and the others dim through the softmax; release returns it to
  the model's value over 1 s. `S` cycles sentences. `set(p)`: selects word
  `round(p (n - 1))`.
- **Captions:**
  - start: "A sentence. Every word looks back at the words before it."
  - first selection: "Each has a fixed budget of attention, spread by a real model's weights."
  - selecting `it` in sentence 1: "Here, it looks back across the sentence to the lighthouse."
  - pulling a beam: "Brighten one, and the others dim. The budget is fixed."
- **Codex:** "Attention weights are a softmax of scaled dot products
  `q · k / sqrt(d)`, so they are positive and sum to one. The weights shown
  are GPT-2 small's, layer L, head H (named per sentence). Tag: exact (real
  weights)."
- **Acceptance** (`--p=0.6,0.9`): beams visible; the `it` frame's brightest
  beam lands on `lighthouse` (if X3's data says otherwise, report it).
- **Out of scope:** multi-head views (T4), computing the model in the page.

---

## T4 `multi-head-positional`: The clocks

- **File:** `llms/multi-head-positional.html`. **Tag:** exact.
- **Idea:** each word carries clocks, each running at its own speed. Two
  words compare the differences of their times, so only their distance
  apart matters. The fast hands tell near from very near; the slow ones tell
  near from far.
- **Maths:** rotary position encoding with `d = 16`: eight frequencies
  `omega_i = 10000^(-2i/16)`, `i = 0 .. 7`; a word at position `m` rotates
  each pair `(q_{2i}, q_{2i+1})` by `m omega_i`. Fixed `q` and `k` vectors
  from `mulberry(16)`, Gaussian. Score between positions `m` and `n`:
  `sum_i Re[(q_i e^{i m omega_i}) conj(k_i e^{i n omega_i})]`, which depends
  only on `m - n`.
- **Layout:** twelve words in a row ("the keeper of the light climbs the
  stair to the lamp room"); above each, a column of eight clock faces
  (fastest at the bottom), hands at `m omega_i`. One word (the query) is
  highlighted; the score to every other word is a glow on that word's
  lamp (softmax over the row for display).
- **The spark:** the query word's position, continuous (horizontal track,
  `m = 11 p`): its hands turn as it slides; the scores update. `Shift` with
  a drag (or `M`) moves the whole sentence together: every clock turns, the
  scores stay. `set(p)` as usual.
- **Captions:**
  - start: "Each word carries clocks, each running at its own speed."
  - first slide: "Slide a word along the sentence, and its hands turn."
  - whole sentence moved: "Move every word together, and nothing changes. Only the distance between them counts."
  - after 10 s: "The fast hands tell near from very near. The slow ones tell near from far."
- **Codex:** "Rotary encoding rotates query and key pairs by angles
  proportional to position, at geometric frequencies. Their dot product
  depends only on the offset `m - n`. (Sinusoidal encodings added to the
  input only roughly have this property.) Tag: exact."
- **Acceptance** (`--p=0,0.5,1`): the clocks' hands differ; the glow pattern
  moves with the query.
- **Out of scope:** multiple heads on screen beyond one, learned positions.

---

## T5 `transformer-block`: The nave and the procession (flagship)

- **File:** `llms/transformer-block.html`. **Tag:** exact (real model).
  **Depends on X3.**
- **Idea:** a nave with one bay per layer is the residual stream. A word's
  light walks down it; in each bay it is read and written to, and the walls
  show what the model would say if it stopped there: the logit lens. The
  word changes its mind bay by bay, and is born at the end.
- **Data:** from X3: for four prompts, the logit lens at the last position:
  top-8 tokens and probabilities after each of GPT-2 small's 12 layers (and
  the embedding), plus the norm of each layer's write to the stream.
- **Layout:** one-point perspective down a nave of 12 bays (arches drawn in
  motes, 60,000 in all); the procession: the token's light (the spark) walks
  from the entrance to the altar; on the walls of each bay, the top guesses
  at that layer as glyphs in light, size and brightness by probability; the
  bay's arch glows by the size of its write. At the altar, the final word.
- **The spark:** the walk, `layer = 12 p` (vertical track read as forward
  along the nave); the camera follows. `S` cycles prompts. `set(p)` as usual.
- **Beats:** early bays guess generic words; somewhere in the middle the
  right word appears faintly and grows: hold where it first leads.
- **Captions:**
  - start: "A sentence's last word walks down a nave of twelve bays."
  - first bay: "In each bay it is read, and written to."
  - walking: "The walls show what the model would say if it stopped here."
  - the final word first leads: "It changes its mind, bay by bay."
  - the altar: "And at the end, the next word is born."
- **Codex:** "A transformer keeps a residual stream that every layer reads
  from and adds to. Decoding the stream early with the final unembedding (the
  logit lens) shows the prediction forming. Model: GPT-2 small (12 layers).
  Tag: exact (real activations)."
- **Acceptance** (`--p=0,0.5,1`): the nave; guesses on the walls; the final
  word at the altar.
- **Out of scope:** attention patterns (T3), MLP internals.

---

## T6 `next-token-training`: Babble to sense

- **File:** `llms/next-token-training.html`. **Tag:** exact (the plot is
  plain). **Depends on X1.**
- **Idea:** a line of text written in light by a tiny model at successive
  moments of its training: noise, babble, words, sentences.
- **Data:** from X1: `charlm.json`: 30 checkpoints (log-spaced in steps),
  each with 240 characters sampled from the same seed and prompt at
  temperature 0.8, and the training loss curve.
- **Layout:** three lines of glyphs centred, each character a quad;
  checkpoint changes cross-fade per character (changed characters dissolve
  into dust and re-form). A plain small plot of the loss (log-log axes) in
  the lower right, thin lines, the current checkpoint marked.
- **The spark:** training progress, checkpoint `29 p` (vertical track).
- **Beats:** the first real word appearing is the moment: hold, with the word
  briefly brighter.
- **Captions:**
  - start: "A tiny model, before it has read anything, writes noise."
  - early: "It learns which letters follow which."
  - first real word: "Its first word."
  - late: "It never learns meaning directly. Only, over and over, to guess the next letter."
- **Codex:** "A language model is trained to predict the next token; the
  loss is the cross-entropy of its guesses. This one is a tiny character
  model trained on this site's own lessons. Larger models follow smooth
  scaling laws in loss (shown plain). Tag: exact."
- **Acceptance** (`--p=0,0.5,1`): gibberish, partial words, mostly words.
- **Out of scope:** large models, scaling-law fits.

---

## T7 `sampling-and-decoding`: The garden of forking paths

- **File:** `llms/sampling-and-decoding.html`. **Tag:** exact.
  **Depends on X3.**
- **Idea:** a tree of continuations, each branch as bright as its
  probability. A lantern descends, choosing. Temperature is fog; top-p is an
  iris; greedy takes the brightest path and falls into a loop.
- **Data:** from X3: for two prompts, GPT-2 small's next-token
  distributions expanded as a tree of depth 6, top-8 children per node,
  with log-probabilities; and a greedy continuation of 40 tokens (to show the
  loop).
- **Maths:** at temperature `T`, child probabilities `softmax(logit / T)`
  over the stored top-8 (renormalised; the codex says the tail is cut).
  Top-p: keep the smallest set whose probability reaches `p_top`, renormalise.
  The lantern samples with `mulberry(77)`.
- **Layout:** the tree grows downward like a garden of light; branch
  brightness by probability under the current `T`; the lantern's path a long
  exposure; paths not taken stay faint.
- **The spark:** temperature `T = 0.05 + 1.95 p` (vertical track); the
  bead (as defined in the diffusion world's spec): top-p from 0.1 to 1.
  `Space` sends a new lantern; `G` shows the greedy path and its loop.
  `set(p)` as usual and one lantern sent.
- **Captions:**
  - start: "Every next word is a fork. Brightness is probability."
  - after a lantern: "The lantern chooses as it falls, and leaves a trace of everything it did not say."
  - `T < 0.2`: "Cold, it nearly always takes the brightest branch."
  - `T > 1.3`: "Hot, the fog lets in the unlikely."
  - greedy: "Always the brightest, and it walks in circles."
- **Codex:** "Decoding chooses each token from the model's distribution.
  Temperature rescales logits; top-p keeps the smallest likely set. Greedy
  decoding is deterministic and prone to loops. Model: GPT-2 small; only the
  top eight branches per fork are kept. Tag: exact."
- **Acceptance** (`--p=0,0.5,1`): the tree's brightness distribution flattens
  as `T` rises; a lantern path drawn.
- **Out of scope:** beam search, typical sampling.

---

## T8 `rlhf`: The kite

- **File:** `llms/rlhf.html`. **Tag:** exact (closed form).
- **Idea:** a field of possible answers, and a kite tethered to what the
  model already says. The wind is the reward. Loosen the string and the kite
  follows the wind; too loose and it flies to a corner the reward model loves
  and nobody else does.
- **Maths:** 1,600 answers on a 40 × 40 field over [-1, 1]². Reference
  policy `pi_ref(a) ∝ exp(-|a - (-0.2, -0.1)|^2 / (2 · 0.3^2))`. Reward
  `r(a) = 1.0 exp(-|a - (0.35, 0.3)|^2 / (2 · 0.25^2)) + 2.5 exp(-|a - (0.85, -0.85)|^2 / (2 · 0.05^2))`
  (a broad good region and a narrow spurious spike in a corner). The
  optimum of `E[r] - beta KL(pi || pi_ref)` is
  `pi*(a) ∝ pi_ref(a) exp(r(a) / beta)`. The kite sits at `E_{pi*}[a]`.
- **Layout:** the field from above as a meadow of 1,600 tufts (each a
  cluster of 40 motes), brightness `pi*(a)` normalised to its max; the wind
  as faint streaks along `grad r`; the anchor at `pi_ref`'s mean; the kite
  (a diamond of light) on a string (a catenary of motes) from the anchor;
  the string's tension shows `beta`: thick and taut at large `beta`, thin
  and slack at small.
- **The spark:** `beta = 10^(1 - 3p)` (vertical track; 10 down to 0.01).
- **Beats:** the kite drifts toward the good region as `beta` falls; then,
  past a threshold, it snaps to the spike: hold there.
- **Captions:**
  - start: "A field of possible answers, and a kite tethered to what the model already says."
  - after 3 s: "The wind is the reward."
  - `beta < 2`: "Loosen the string, and the kite follows the wind."
  - kite within 0.15 of the spike: "Too loose, and it flies to a corner the reward model loves and nobody else does: reward hacking."
  - after the snap, `beta > 1` again: "The string is the KL penalty: how far the model may stray from where it began."
- **Codex:** "RLHF maximises reward minus `beta` times the KL divergence
  from the reference model. The optimum is `pi* ∝ pi_ref exp(r / beta)`:
  small `beta` lets a flawed reward pull the policy to its flaws. Tag: exact
  (the closed form; real training approximates it)."
- **Acceptance** (`--p=0,0.5,1`): the kite near the anchor; near the good
  region; at the spike.
- **Out of scope:** PPO, DPO by name beyond the codex, preference data.
