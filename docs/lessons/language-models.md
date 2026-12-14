# Language models

Show the token sequence, selected position and active operation together. Use small inspectable arrays. Label hand-set weights and scores. A token, a displayed word and a byte are different units. Distinguish training, inference and sampling.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

**Engineering review.** All seven notebook experiments below and the self-attention pilot were verified in Chromium at 390 × 844 (emulated touch and reduced motion) and 1366 × 768, covering overlapping BPE seams and fragment-only free text, 3D orthographic embedding projection with zero-vector cosine handling, RoPE common-shift invariance, pre-norm residual branch isolation, masked next-token loss, pinned uniform draw decoding with undo, and KL-regularised policy comparison (`e2e/language-models.spec.ts` and `e2e/attention.spec.ts`). Physical touch devices, assistive technology and independent learner sessions remain pending.

## `tokenisation-bpe`

**Tokenisation with BPE**

**Study question.** How do repeated character pairs become a vocabulary? A finished segmentation hides why these boundaries were chosen.

**First view and interaction.** Begin with editable text and a seam between each symbol. Selecting a pair highlights every occurrence and outlines the non-overlapping merges that will actually happen. Merge once, recalculate adjacent counts or undo. Apply the resulting ordered rules to a second string without retraining.

**Mathematical contract.** Define a character-level teaching variant with visible whitespace, no normalisation and left-to-right replacement. Treat a Unicode code point as the initial unit. Count overlapping pairs and break frequency ties by earliest position. Keep training counts separate from encoding with learned ranks. Explain how byte-level starting vocabularies differ.

**Visual test.** On ‘aaaa’, draw three overlapping seam brackets above the text and two disjoint replacements below. Commit the leftmost pair and strike the competing middle seam as its first symbol is consumed. Preserve original character spans through undo and line wrapping. A frequency badge alone would predict an impossible third replacement.

**First build.** Begin with the tiny corpus ‘low low lower’. Maintain a symbol sequence and ordered list of learned merges. Compute the candidate counts from the current sequence. Train the most frequent pair at each pass. Label any other manual choice as an intervention. Apply replacements once per pass and store snapshots to support undo.

**Design decision from Bayes.** Keep an inspection bracket over all candidate seams and a second bracket over the subset actually consumed. Overlapping pairs can belong to the first set twice through a shared symbol, yet that symbol can be used only once. Anchor both brackets to code-point offsets across line wraps. A trained rule shown on new text must keep its rank even when local pair frequencies change.

**Small screens and input.** Place “Merge this pair” by the active control. Keep the counted and consumed seams on the same text fragment. Wrap tokens without inserting separators. Make each pair a named button and offer a text transcript of the merge history. Reconstruct the exact input on reset.

**Verification and fresh case.** In aaaa the pair aa is counted three times but merges twice. Test spaces and repeated symbols. Ask whether an unseen pair can be merged just because it is frequent at inference. It needs an existing rule.

## `embeddings`

**Embeddings** · Related maths · [Tokenisation with BPE](language-models.md#tokenisation-bpe), [Vectors and dot-product similarity](linear-algebra.md#vectors-and-dot-product)

**Study question.** Is a nearby label in a two-dimensional projection a reliable nearest neighbour? A point cloud alone lets screen distance masquerade as model similarity.

**First view and interaction.** Start with a tiny table of three-dimensional token vectors. Select a token to lift its row into a projected scatterplot. Rotate the viewing plane while keeping the full-space neighbour list fixed. Reveal the missing coordinate as a depth bar and compare raw dot product with cosine.

**Mathematical contract.** Show lookup as row selection, equivalent to a one-hot vector times the table. Compute rankings from original coordinates. Label synthetic vectors, metric, projected distances and undefined zero-vector cosine. Differentiate input embeddings from contextual states produced later in a transformer.

**Visual test.** Select (1,0,1) and unfold the hidden coordinate of its overlapping neighbour (1,0,−1). On the same two rows pair the +1 product on x with the −1 product on z. They cancel. Switch to the xz plane and keep those products attached while the visible points separate. A camera change should never reorder the full-space list.

**First build.** Use six explicit rows of three numbers, including a pair with coincident projections. Begin with an orthographic SVG projection. Preserve full coordinates for distances and make omission of the hidden axis visible before enabling camera rotation.

**Design decision from Gradients.** Keep the original vector and the omitted coordinate beside the projection. When two points coincide on screen, give each a selectable row. Rotate to expose their separation without changing the chosen neighbour or full-space score. A zero-length vector should remove its cosine ranking explicitly while keeping the dot product available.

**Small screens and input.** Place “Switch the viewing plane” by the active control. Pin both original rows and their score beneath the coincident marks. Use selectable coordinate planes and a table of vector values, with orbit an enhancement. Offer a neighbour picker for coincident points.

**Verification and fresh case.** Vectors (1,0,1) and (1,0,−1) coincide in the xy view yet have cosine zero. Double the second vector and ask which comparisons change. The xy projections separate while cosine stays zero and the dot product stays zero.

## `self-attention`

**Self-attention** · Related maths · [Embeddings](language-models.md#embeddings), [Matrices as transformations](linear-algebra.md#matrices-as-transformations)

### Pilot attention

**Study question.** How does one token combine information from others? A complete heatmap makes it hard to follow one output back to its ingredients.

**First view and interaction.** Choose one query from a short sequence. Give its keys adjustable directions and each value a distinct two-dimensional endpoint. Changing a key redistributes a unit-length weight strip. Draw the output as a weighted balance point among value endpoints. Let visitors move a value without changing the weights. Offer the full attention matrix as an inspection view.

**Mathematical contract.** Compute zⱼ = q·kⱼ/√dₖ, mask forbidden positions before stable softmax and sum αⱼvⱼ. Show one row numerically. Require at least one allowed key. Use explicit toy arrays and distinguish independent Q, K and V edits from editing an input embedding, which can change all three.

**Visual test.** Pin a query with two equally weighted allowed values (2,0) and (0,2). Move the first to (4,0). Its half of the strip stays fixed while the output travels half the displacement. Restore the values and raise only the first logit by ln 3. The strip splits ¾ to ¼ and the output divides the original segment at (1.5,0.5). Connect each strip segment to its scaled value arrow. A heatmap cannot distinguish these edits.

**First build.** Start with four tokens and key dimension two. Make a selected row calculation independently reproducible with explicit Q, K and V arrays. Render weighted endpoints in SVG. Toggle causal masking without rewriting the array values.

**Small screens and input.** Place “Move this value” by the active control. Keep the fixed weight segment and new output tip beside the moving endpoint. Keep the token selector, active weight and output visible. Stack selectable key and value editors. Use arrow keys to change a coordinate and announce the updated pair.

**Verification and fresh case.** For two equal allowed logits and values (2,0),(0,2), expect (1,1). Mask the second and obtain (2,0). Ask whether moving a masked future value changes this output. Its weight remains zero.

**Pilot implementation.** Four synthetic tokens have independent query, key and value arrays. Start with the second query under the causal mask. Numbered handles stay selectable when their weight is zero. Hollow handles can move without adding a step. The diamond ends the sum of coloured steps. The dashed copy stores the output and all four weights. Compare the selected contribution before and after an edit, including a reload. The 3:1 example restores the initial inputs except for one key coordinate, adding √2 ln 3 to its x component. It is a preset, so compare it to the default before interpreting the difference. If value points coincide, use the numbered selectors and sliders.

## `multi-head-positional`

**Multi-head attention and positional encoding** · Related maths · [Self-attention](language-models.md#self-attention)

**Study question.** How can two heads look at the same tokens differently, and where does order enter? Drawing more arcs makes both causes hard to separate.

**First view and interaction.** Keep one token pair selected across two small heads with different projections. Shift all position indices together, then change only their separation. Show the relative angle and score of each head. Independently toggle positional rotation and reveal the concatenated outputs and final mixing matrix.

**Mathematical contract.** Demonstrate one RoPE plane per head with frequencies stated in radians per position. Use `(Rₘq)·(Rₙk) = q·Rₙ₋ₘk`. Hold content and allowed keys fixed in shift comparisons. Normalise separately within each head. Distinguish this mechanism from additive position embeddings and from learned claims about head roles.

**Visual test.** Turn the entire sequence by one position and retain a tracing of the opening between the selected query and key in each head. Then move only the key one position farther. With aligned base vectors and frequencies π/2 and π, the new gaps from an initial separation of zero are a quarter and half turn. Show raw dot products before scaling. Keep competing keys fixed for the second edit and compare each head’s own normaliser.

**First build.** Use two heads and four positions. Compute rotated queries and keys from the original vectors each time. Keep absolute position offset independent of sequence length. Preserve all selected row logits and weights for a before/after comparison.

**Design decision from Self-attention.** Let the reader carry one query and key pair between heads. Lock content and mask while adjusting positions, then lock positions while switching projection matrices. A common shift should rotate each head’s geometry without changing any within-head weight. Keep the heads’ separate denominators visible before concatenating their outputs.

**Small screens and input.** Place “Shift every position” by the active control. Keep the two relative angles visible even when editing one head. Use shared position steppers, a head selector and a pinned comparison row. Offer exact coordinate tables for both rotations.

**Verification and fresh case.** For identical unit vectors with frequency π/2, one-position separation gives dot zero. A common shift preserves it. At the original frequency ask which separation restores the original aligned dot product of 1. Four positions give a full turn. Use the isolated pair for this comparison.

## `transformer-block`

**The transformer block** · Related maths · [Multi-head attention and positional encoding](language-models.md#multi-head-positional), [Residual connections and normalisation](deep-learning.md#residuals-and-normalisation)

**Study question.** What actually changes in one transformer block? A wiring diagram alone hides which operations mix tokens and which act per token.

**First view and interaction.** Lay out a few short feature rows. Select a token and peel back its two additive updates. Toggle either branch to compare the incoming row, the update and their sum. Trace one changed input feature across all rows with and without causal masking.

**Mathematical contract.** Use a specified pre-norm block `U=X+Attention(LN(X))`, `Y=U+MLP(LN(U))`. Show tensor shapes, row-wise normalisation, shared MLP parameters and residual dimensions. Use small fixed weights, no dropout and a documented activation. Provide the actual numeric matrices.

**Visual test.** Nudge one feature of the last token. Compare the first row with its pinned original at the input, after attention and after the MLP. With causal masking the first difference stays zero throughout. Use weights that give a visible first-row change under unrestricted attention, then bypass attention and see it vanish. Mark the earliest changed row at each join so inherited changes are distinguishable from new mixing.

**First build.** Use three tokens with four features, two attention heads and a small fixed MLP. Cache a forward trace for each branch. Show the MLP input explicitly so visitors can see that attention has already mixed information across positions.

**Design decision from SVD.** Treat each residual addition as a signed correction to the selected feature row. Compare the two intermediate sums before inspecting the final row. A change to attention also changes the MLP input, so a bypass must recompute all downstream rows. Store the original forward trace for comparison. Never reuse a stale second correction.

**Small screens and input.** Place “Change the last token” by the active control. Show the selected earlier row before and after each branch beside the mask switch. Stack input, change and result for one row. A token list reports which rows changed. Branch toggles preserve identical inputs.

**Verification and fresh case.** Zero both branch outputs and expect Y = X. Test a constant row with positive ε. With the causal mask on, change the first token instead. Ask which rows can change. Every row can attend to the first, though particular weights can cancel its effect.

## `next-token-training`

**The training objective and scaling** · Related maths · [The transformer block](language-models.md#transformer-block), [Maximum likelihood](probability.md#maximum-likelihood)

**Study question.** Which prediction is penalised at each position, and how does that relate to scaling? A single loss number hides label alignment.

**First view and interaction.** Slide a target ribbon one position left under an input sequence. Each matched column exposes the probability assigned to its next token. Edit that probability with the remainder renormalised and watch its loss contribution change. A separate optional budget view trades parameter count against training tokens.

**Mathematical contract.** Use the mean of −ln p(target) over valid targets only. Label padding, sequence ends, causal input and perplexity exp(loss). For the budget view declare the illustrative assumption C ≈ 6ND for dense training. A fitted power law needs explicit coefficients and provenance. Avoid claiming a universal optimum.

**Visual test.** Keep the seam between B and C visible. Halve the probability assigned to C after prefix AB. Just that column gains ln 2 in loss. Divide the extra length across three valid targets to show why the mean rises by ln 2 / 3. Append padding and keep the three divisor marks intact. A shifted ribbon without the valid count cannot explain the average.

**First build.** Use inputs [A, B, C, PAD] with targets [B, C, EOS, ignore]. Maintain an explicit loss mask. Compute log probabilities stably. Return ‘no target’ when every target is masked. Keep the budget example independent of the token fixture.

**Design decision from Bayes.** Place one bracket over valid target positions. Shift the ribbon by one token, then add padding without extending the bracket. Keep an end-of-sequence token distinct from an ignored position. When every target is ignored show no mean. The optional compute-budget comparison should have its own units and leave the alignment unchanged.

**Small screens and input.** Place “Change the chance of C” by the active control. Keep the matched column and divisor marks in view. Show one selected prefix, its target and contribution with previous/next buttons. The budget comparison uses a separate constant-compute control.

**Verification and fresh case.** For target probabilities ½ and ¼, mean loss is 1.5 ln 2 and perplexity √8. For [A,B,PAD] with an explicit end token as the final target, ask which prediction B supplies. It scores EOS and the mean has two terms. Separately ask what doubling N does at constant C under the stated approximation. It halves D without by itself predicting quality.

## `sampling-and-decoding`

**Sampling and decoding** · Related maths · [The training objective and scaling](language-models.md#next-token-training), [Entropy, cross-entropy and KL](probability.md#entropy-cross-entropy-kl)

**Study question.** Why can identical scores produce different continuations? Repeatedly generating a sentence changes the context before the first decision can be inspected.

**First view and interaction.** Lay out a probability ribbon for the next token and place one reproducible uniform draw on it. Adjust temperature, then choose a top-k or nucleus cutoff. Show removed mass and renormalised boundaries around the same draw. Only append the token when explicitly requested. Allow undo.

**Mathematical contract.** Use stable softmax of logits divided by T > 0. Define T = 0 as a separate greedy rule with deterministic ties. For nucleus sampling retain the smallest descending prefix reaching p, 0 < p ≤ 1. Use stable tie order and half-open intervals. Label any prewritten continuation table.

**Visual test.** Pin a vertical needle at 0.6 through two aligned ribbons. Strike the last 0.2 on the upper ribbon, then stretch the surviving 0.8 to unit width below. Trace the boundary at 0.5 to 0.625 as it crosses the needle. A redraw or resort would give a second reason for a different token.

**First build.** Use five named tokens and a fixed seed. Keep logit order separate from display order. Use the same descending order on both ribbons with the same draw and context. Reuse one draw while editing parameters. If context is advanced, store the prior logits, draw and selected token for exact replay.

**Design decision from Self-attention.** Pin the draw to the unit interval while changing the allowed set. Keep excluded tokens selectable in the ranked list and show their former mass beside the renormalised strip. If a boundary lands exactly on the draw, identify the owner using the half-open rule. Switching to greedy selection should retire the draw marker until stochastic sampling resumes.

**Small screens and input.** Place “Move the cutoff” by the active control. Keep both boundaries and the fixed draw aligned. Provide a numeric draw in [0,1), a resample button and a sorted probability list with excluded tokens marked. Keep the chosen token visible.

**Verification and fresh case.** For (0.5,0.3,0.2) and p = 0.75, keep two tokens with probabilities 0.625 and 0.375. For a fresh draw of 0.7, ask whether changing the same cutoff changes its token. It stays in the second interval.

## `rlhf`

**RLHF and preferences** · Related maths · [Sampling and decoding](language-models.md#sampling-and-decoding)

**Study question.** How do preference scores and a reference policy pull a model in different directions? A single reward dial hides the distribution being changed.

**First view and interaction.** Choose between two short synthetic responses. Turn pairwise reward differences into a preference probability, then redistribute policy mass among three replies. Pin the reference distribution and display expected reward, divergence and objective together. Reveal a manually labelled counterexample where the reward proxy favours verbosity.

**Mathematical contract.** Use sigmoid(r₁−r₂) for pair preference and Eπ[r]−β KL(π‖πref) for a finite policy with positive reference probabilities. At β > 0 show the exact optimum proportional to πref exp(r/β), computed stably. Label it a toy optimisation distinct from training a language model with PPO.

**Visual test.** Set rewards to (1,0,0). Move policy mass from the reference to (0.8,0.12,0.08). The policy gains 0.3 in expected reward while KL rises by about 0.193 nats. Mark the reward gain and subtract β times this same divergence on a common objective scale. At β = 1 the change is favourable and at 2 it reverses. Keep the pairwise preference fixed throughout.

**First build.** Use three replies with a strictly positive reference such as (0.5,0.3,0.2). Measure KL in nats and β in reward units per nat. Show the objective in reward units. Show the exact reweighted solution beside a manual policy and mark zero-probability terms by continuity. At β = 0 show the reward-maximising set.

**Design decision from Vectors.** Pin both the reference policy and a candidate policy before changing β. Keep expected reward and unscaled KL alongside their weighted difference. Turning β alone can reorder the candidates without changing either distribution. Give the exact optimum a separate marker and require an explicit action to replace the manual policy with it.

**Small screens and input.** Place “Move mass to this reply” by the active control. Keep the gain and weighted penalty on one signed axis. Offer probability steppers preserving total mass, a β input and restore-reference action. Provide a per-response contribution table.

**Verification and fresh case.** Equal rewards recover the reference at positive β. Adding a constant leaves the optimum unchanged. Ask why raising predicted reward can worsen the held-out preference. An imperfect reward model can favour a spurious feature.
