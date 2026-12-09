# Part VII · Language models: Plates XXXV–XLII

Designs, 9 December 2026. Conventions in [README.md](README.md). Pigment:
`PIGMENT.llms` (ultramarine). The self-attention hero (`sketches/plates/attention.html`)
is the visual reference for the Part: words set in type on a baseline, arcs as
swelling engraved lines whose weight is the attention. **Use the real data** in
`public/data/` (each lesson's existing `model.ts` shows how it is loaded):
`bpe-merges.json`, `glove-3k.json`, `gpt2-attention.json`, `gpt2-lens.json`,
`charlm.json`, `gpt2-tree.json`.

---

## PL. XXXV · tokenisation-bpe

Title `TOKENS.`

**Idea.** A sentence set in **movable type**: one sort per character. Each merge
ligatures a pair into a single sort (the letters joined under one engraved
bracket). Pull the merges and the line of type gets shorter.

- **Fig. 2 · The composing stick** (centre). The data's `sentence` as type sorts in
  ruled boxes, two or three lines; a merge re-cuts the pair as one box.
- **Fig. 1 · The merge table** (left). The last eight merges, numbered.
- **Fig. 3 · One ligature** (roundel). The newest merged pair, with its rank.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *letters* | no merges | Count the sorts |
| II | *first merges* | pulling I → II: merges 0 → 20 | Find the first pairs to join |
| III | *two hundred* | 200 merges | Find a whole word in one sort |
| IV | *two thousand* | 2,000 | Find the words still split |
| V | *a new word* | turn buttons choose an unusual word set beside the sentence | Find how a word never seen gets read |
| VI | *the count* | tally: characters vs tokens, and the ratio | Read how much shorter the line became |

Honesty: **exact** (merges learned on the recorded corpus).

---

## PL. XXXVI · embeddings

Title `AN ATLAS OF WORDS.`

**Idea.** Words as **places on an engraved map** (`glove-3k`, first two principal
components): place names in italic, with the density of words as stipple. Nearness
is meaning; an analogy is a parallelogram surveyed across the map.

- **Fig. 2 · The map** (centre). 3,000 words as stipple; about 60 labelled
  (collision-free); a chosen word's ten neighbours ringed with leaders.
- **Fig. 1 · The other two directions** (left). The same words on PC 2 × PC 3.
- **Fig. 3 · Neighbours by cosine** (roundel). The ten neighbours as a ledger,
  computed in the full dimension (not the map's two): the map can mislead.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the map* | stipple and labels | Find a region by its names |
| II | *a word* | "river" with neighbours | Read the neighbours |
| III | *the map misleads* | a neighbour far on the map but near by cosine is washed | Find the neighbour the map put far away |
| IV | *an analogy* | king − man + woman: the parallelogram ruled | Check where the fourth corner lands |
| V | *another* | turn buttons: three more analogies (one fails) | Find the analogy that fails |
| VI | *other words* | turn buttons choose the probe word from eight | Find a word with a surprising neighbour |

Honesty: **exact** (GloVe vectors, licence in the codex).

---

## PL. XXXVII · self-attention

Title `SELF-ATTENTION.`

**Idea.** Port the attention hero: a sentence set in type, and from the chosen
query word **engraved arcs** to every earlier word, each arc's weight its
attention (GPT-2 small, real weights). The softmax bars stand under the words.

- **Fig. 2 · The sentence and its arcs** (centre).
- **Fig. 1 · Scores before the softmax** (left). q·k/√d per key as a hatched bar.
- **Fig. 3 · The strongest arc** (roundel). The pair and its weight.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the sentence* | type only | Guess what "it" refers to |
| II | *one query* | query = `targetIndex` | Find the word it attends to most |
| III | *scores* | Fig. 1 raw scores | Compare the raw scores with the weights |
| IV | *sharper* | pulling III → IV divides scores by a falling temperature | Watch the softmax pick one word |
| V | *no peeking* | the causal mask: later words burnished | Find why no arc goes right |
| VI | *every word* | turn buttons move the query along the sentence | Find a word that attends to itself |

Honesty: **exact** (recorded GPT-2 weights for one head).

---

## PL. XXXVIII · multi-head-positional

Title `ORDER AND HEADS.`

**Idea.** Position as **dials**: each frequency of RoPE is an engraved clock face
turned by position. Two words' dials differ by a fixed angle that depends only on
their distance, so shifting both leaves the score unchanged. Then three heads,
three rows of arcs, three different habits.

- **Fig. 2 · Dials** (centre, states I–V). Four dials (frequencies) for word m and
  four for word n, hands at m·θᵢ and n·θᵢ; the score written.
- **Fig. 2 · Three heads** (state VI, re-cut). One sentence, three rows of arcs.
- **Fig. 1 · A bag of words** (left). The same words shuffled: identical scores
  without position.
- **Fig. 3 · The angle between** (roundel). One dial pair, the angle (n − m)θ.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *no order* | Fig. 1 only, dials at zero | Find what attention without position cannot tell |
| II | *position m* | pulling I → II turns m's dials 0 → 5 | Watch the fast and slow dials |
| III | *position n* | n's dials | Read the angle between the two words |
| IV | *shift both* | turn buttons add the same offset to m and n | Check the score does not change |
| V | *farther apart* | pulling IV → V increases n − m | Watch the score fall with distance |
| VI | *three heads* | three heads' arcs | Find the head that looks one word back |

Honesty: **exact** for RoPE arithmetic; the heads are recorded GPT-2 heads.

---

## PL. XXXIX · transformer-block

Title `ONE LAYER.`

**Idea.** An **architectural section**: four token streams rise as columns
through the floors of a block (norm, attention, add, MLP, add). Attention floors
have bridges between columns; MLP floors have closed rooms. With the logit lens
(`gpt2-lens.json`), each floor is labelled with the word the stream would say if
it stopped there.

- **Fig. 2 · The section** (centre). Columns for the last four tokens of a prompt;
  floors ruled; bridges as engraved arches weighted by attention; at each floor the
  lens's top word in small italic.
- **Fig. 1 · The stack** (left). Twelve layers in miniature, the current one ringed.
- **Fig. 3 · The stream's size** (roundel). `streamNorms` and `writeNorms` as two
  engraved bar rows.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *entering* | embeddings at the ground floor | Read what each column says at the start |
| II | *bridges* | attention floor of layer 0 | Find the bridge that carries the most |
| III | *rooms* | the MLP floor | Find the floor that does not mix columns |
| IV | *climbing* | pulling III → IV steps layers 0 → 11 | Watch the last column's word change |
| V | *the answer* | the final layer: the answer appears at `firstLeadLayer` | Find the layer where the answer first leads |
| VI | *other prompts* | turn buttons: the four prompts | Find a prompt answered early |

Honesty: **exact** (recorded GPT-2 small activations).

---

## PL. XL · next-token-training

Title `PREDICTING THE NEXT WORD.`

**Idea.** **Teacher forcing as a row of wagers**: at every position of a line of
text, the model's probability for the true next character is a hatched column;
training raises every column at once. The loss is the ink missing above them.

- **Fig. 2 · The wagers** (centre). The prompt from `charlm.json` set in type; under
  each character a column 0–1 for p(next | so far), the gap above it hatched in
  the crossing family (−log p written for three of them).
- **Fig. 1 · Loss against training** (left).
- **Fig. 3 · One position** (roundel). The full next-character distribution as bars.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *untrained* | uniform: every column 1/35 | Read the price of knowing nothing |
| II | *training* | pulling I → II through checkpoints | Watch every column rise at once |
| III | *trained* | final | Find the position still hard to guess |
| IV | *one position* | turn buttons move the roundel's position | Find a position with two good guesses |
| V | *sampling* | text sampled from the trained model, set in italic | Find a word it invented |
| VI | *scale* | a log–log line of loss against compute (reference values) | Read how loss falls with scale |

Honesty: **exact** for the character model; the scaling line is a published
reference curve (cited in the codex).

---

## PL. XLI · sampling-and-decoding

Title `CHOOSING THE NEXT WORD.`

**Idea.** The continuations as an **engraved tree** (`gpt2-tree.json`): branches
whose weight is probability. Temperature thickens or thins the branches; top-k and
top-p prune them, burnished out.

- **Fig. 2 · The tree** (centre). Depth 3 from the prompt, branches labelled.
- **Fig. 1 · The first step's distribution** (left). Bars.
- **Fig. 3 · The greedy path** (roundel). The prompt and the greedy text.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the tree* | T = 1 | Find the most likely branch |
| II | *greedy* | the greedy path heavy | Read where greedy goes |
| III | *cold* | pulling II → III: T to 0.3 | Watch the branches thin |
| IV | *hot* | T = 1.8 | Find the branches that grew |
| V | *top-k* | turn buttons: k = 1, 3, 5, 10 | Find what top-k cuts |
| VI | *top-p* | turn buttons: p = 0.5, 0.8, 0.95 | Compare with top-k |

Honesty: **exact** (recorded GPT-2 probabilities, pruned tree as noted in the data).

---

## PL. XLII · rlhf

Title `LEARNING FROM PREFERENCES.`

**Idea.** The policy as a row of hatched bars over eight responses; a **tether**
(an engraved rope) ties it to the reference policy. Loosen the tether (lower β)
and the mass runs to the highest reward, including a response the reward model
overrates.

- **Fig. 2 · The bars and the tether** (centre). Reference policy as hairline bars,
  policy as hatched bars, reward model scores above each as small engraved
  markers, the true human preference as a dashed row; KL written.
- **Fig. 1 · Preference pairs** (left). Bradley–Terry: three pairs with the
  preferred one marked, the reward difference written.
- **Fig. 3 · The hacked response** (roundel). Its reward-model score vs its human
  score.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *reference* | the policy equals the reference | Find the response people like best |
| II | *rewards* | reward scores appear | Find the response the reward model overrates |
| III | *tight* | β = 2 | Watch the policy move a little |
| IV | *loosening* | pulling III → IV lowers β to 0.1 | Watch the mass run |
| V | *hacked* | β = 0.02: most mass on the overrated response | Compare its reward with what people think |
| VI | *the pairs* | Fig. 1 complete | Find how pairs become a reward |

Honesty: **exact** for the closed-form optimum π ∝ π_ref · exp(r/β) on eight
responses; the responses and scores are illustrative (the codex says so).
